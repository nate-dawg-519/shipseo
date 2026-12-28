import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { audit, diff, renderReport } from "../src/index.js";
import { toWebReport } from "../web/server.js";
import { page } from "./helpers/server.js";

type Answer = { body: string; type?: string; delay?: number; status?: number; headers?: Record<string, string> };
const closers: (() => void)[] = [];
afterEach(() => {
  while (closers.length) closers.pop()!();
});

async function site(answer: (path: string, origin: string) => Answer | undefined): Promise<string> {
  const server = createServer((req, res) => {
    const a = answer(req.url ?? "/", `http://${req.headers.host}`) ?? { status: 404, body: "no" };
    setTimeout(() => {
      res.writeHead(a.status ?? 200, { "content-type": a.type ?? "text/html", ...a.headers });
      res.end(a.body);
    }, a.delay ?? 0);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  closers.push(() => {
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

const index = (origin: string, n: number) => `<sitemapindex>${Array.from({ length: n }, (_, i) => `<sitemap><loc>${origin}/s${i}.xml</loc></sitemap>`).join("")}</sitemapindex>`;
const home = { body: page({ links: ["/a/"] }) };

describe("the time limit while sitemaps are read", () => {
  const slow = (delay: number) => (path: string, origin: string): Answer | undefined => {
    if (path === "/robots.txt") return { body: `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n` };
    if (path === "/sitemap.xml") return { type: "application/xml", body: index(origin, 10) };
    if (/^\/s\d/.test(path)) return { type: "application/xml", body: `<urlset><url><loc>${origin}/</loc></url></urlset>`, delay };
    if (path === "/" || path === "/a/") return home;
  };

  it("stops at half the limit, still reads the pages, and claims nothing about the sitemap", async () => {
    const origin = await site(slow(600));
    const started = Date.now();
    const r = await audit({ url: origin + "/", timeLimitMs: 2000, deep: false });
    expect(Date.now() - started).toBeLessThan(3500);
    expect(r.context.pages.length).toBe(2);
    expect(r.context.crawl.sitemapUnfinished).toMatch(/read 1 of 10 sitemap files/);
    expect(r.summary.partial).toContain("read 1 of 10 sitemap files");
    expect(r.findings.filter((f) => f.id.startsWith("sitemap."))).toEqual([]);
    expect(renderReport(r)).toContain("read 1 of 10 sitemap files");
    // Nothing found in a file that was not read is not a pass.
    expect(toWebReport(r, origin + "/", { maxPages: 5, timeLimitMs: 2000 }).passed.filter((id) => id.startsWith("sitemap."))).toEqual([]);

    // Nor is it a fix.
    const found = { id: "sitemap.orphan", severity: "low" as const, url: origin + "/a/", evidence: "x", fix: { kind: "sitemap" as const, recipe: "x", safe: true }, verify: "x" };
    const d = diff({ ...r, findings: [found] }, r);
    expect(d.fixed).toEqual([]);
    expect(d.notRechecked).toHaveLength(1);
  }, 15_000);

  it("changes nothing when the sitemaps answer in time or there is no limit", async () => {
    const origin = await site(slow(0));
    for (const timeLimitMs of [undefined, 10_000]) {
      const r = await audit({ url: origin + "/", timeLimitMs, deep: false });
      expect(r.context.crawl.sitemapUnfinished).toBeUndefined();
      expect(r.findings.some((f) => f.id === "sitemap.orphan")).toBe(true);
    }
  }, 15_000);

  it("does not call a sitemap or llms.txt missing when time ran out before the answer", async () => {
    const origin = await site((path) => (path === "/" ? home : path === "/robots.txt" ? { body: "" } : { body: "", status: 404, delay: 3000 }));
    const r = await audit({ url: origin + "/", timeLimitMs: 1000, timeoutMs: 1500, deep: false, max: 1 });
    expect(r.context.llmsTxt.unread).toBe(true);
    expect(r.findings.filter((f) => f.id === "sitemap.missing" || f.id === "ai.llms-txt-missing")).toEqual([]);
  }, 15_000);

  it("does not sit out a long Retry-After, or call the page dead because of it", async () => {
    const origin = await site((path) => (path === "/" ? home : path === "/a/" ? { status: 429, body: "", headers: { "retry-after": "30" } } : undefined));
    const started = Date.now();
    const r = await audit({ url: origin + "/", timeLimitMs: 1500, timeoutMs: 1000, deep: false });
    expect(Date.now() - started).toBeLessThan(5000);
    expect(r.context.pages.map((p) => p.status)).toEqual([200]);
  }, 15_000);
});

describe("hostile sitemaps and robots.txt files", () => {
  it.each([
    ["200,000 open brackets", "<urlset>" + "<".repeat(200_000)],
    ["a lastmod full of spaces", `<urlset><url><loc>/</loc><lastmod>${" ".repeat(200_000)}x`],
    ["a loc full of spaces", `<urlset><url><loc>${" ".repeat(200_000)}`],
  ])("reads %s without stalling", async (_, xml) => {
    const origin = await site((path) => (path === "/" ? home : path === "/sitemap.xml" ? { type: "application/xml", body: xml } : undefined));
    const started = Date.now();
    await audit({ url: origin + "/", deep: false, max: 1 });
    expect(Date.now() - started).toBeLessThan(4000);
  }, 15_000);

  it("still reports badly written dates and curly quotes", async () => {
    const origin = await site((path, o) =>
      path === "/" ? home : path === "/sitemap.xml" ? { type: "application/xml", body: `<urlset xmlns=\u201Cx\u201D><url><loc>${o}/</loc><lastmod>\n 2026-12-01 10:00 \n</lastmod></url><url><loc>${o}/a/</loc><lastmod> 2026-12-01 </lastmod></url></urlset>` } : undefined,
    );
    const q = (await audit({ url: origin + "/", deep: false, max: 1 })).context.sitemap.quality!;
    expect(q).toMatchObject({ lastmodInvalid: 1, lastmodExamples: ["2026-12-01 10:00"], curlyInMarkup: 1 });
  });

  it("checks a huge sitemap against a huge robots.txt from an even sample, and says so", async () => {
    const rules = Array.from({ length: 5000 }, (_, i) => `Disallow: /r${i}/`).join("\n");
    const origin = await site((path, o) =>
      path === "/"
        ? home
        : path === "/robots.txt"
          ? { body: `User-agent: *\n${rules}\nDisallow: /p/\n` }
          : path === "/sitemap.xml"
            ? { type: "application/xml", body: `<urlset>${Array.from({ length: 20_000 }, (_, i) => `<url><loc>${o}/p/${i}</loc></url>`).join("")}</urlset>` }
            : undefined,
    );
    const started = Date.now();
    const r = await audit({ url: origin + "/", deep: false, max: 1 });
    expect(Date.now() - started).toBeLessThan(8000);
    expect(r.findings.find((f) => f.id === "robots.blocked-in-sitemap")?.evidence).toMatch(/looked at/);
  }, 20_000);
});
