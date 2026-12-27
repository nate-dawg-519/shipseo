import { afterEach, describe, expect, it } from "vitest";
import { audit, headlines } from "../src/index.js";
import type { CrawlResult } from "../src/index.js";
import { pageKey } from "../src/page.js";
import { page, serve, type Running, type Site } from "./helpers/server.js";

/**
 * How the page budget is spent. The live site is https://example.test, served locally through --base, so links can
 * use http, https and www spellings of one site. Patterns are from the twelve small business sites in docs/proof.
 */
const LIVE = "https://example.test";
let running: Running | undefined;
afterEach(async () => {
  await running?.close();
  running = undefined;
});

const urlset = (urls: string[]) => ({ body: `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${u}</loc></url>`).join("")}</urlset>` });
const html = (title: string, links: string[] = []) => ({ body: page({ title, links }) });

async function run(site: Site, max = 20): Promise<CrawlResult> {
  running = await serve(site);
  return audit({ url: `${LIVE}/`, base: running.origin, max });
}
const paths = (r: CrawlResult) => r.context.pages.map((p) => new URL(p.requestedUrl).pathname).sort();

describe("page budget", () => {
  it("treats http, https, www and trailing slash as spellings of one page", () => {
    expect(new Set(["http://example.test/about", "https://example.test/about/", "https://www.example.test/about"].map(pageKey)).size).toBe(1);
    expect(pageKey("https://example.test/about?p=1")).not.toBe(pageKey("https://example.test/about"));
    expect(pageKey("https://example.test/")).toBe(pageKey("http://www.example.test"));
  });

  it("reads each page once when the sitemap says http and the links say https", async () => {
    const r = await run({
      "/sitemap.xml": urlset(["http://example.test/privacy-policy", "http://example.test/"]),
      "/": html("Dog groomer in Ely | Peppers", [`${LIVE}/privacy-policy`, `${LIVE}/`]),
      "/privacy-policy": html("Privacy policy | Peppers", [`${LIVE}/`]),
    });
    expect(paths(r)).toEqual(["/", "/privacy-policy"]);
  });

  it("does not spend places on the second spelling of a dead page, and still names it", async () => {
    const dead = ["/project/a/", "/project/b/", "/project/c/"];
    const good = ["/services/", "/contact/", "/portfolio/"];
    const site: Site = { "/": html("Roofer in Bromley | Smith", [...dead.map((p) => `http://example.test${p}`), ...dead.map((p) => LIVE + p), ...good.map((p) => LIVE + p)]) };
    for (const p of good) site[p] = html(`${p} roofing work in Bromley`, [`${LIVE}/`]);
    // Seven pages exist, counted once each; before, three of the seven places went on second spellings.
    const r = await run(site, 7);
    expect(paths(r)).toEqual(["/", ...dead, ...good].sort());
    const finding = r.findings.find((f) => f.id === "http.not-200" && f.url.endsWith("/project/a/"));
    expect(finding?.url).toBe(`${LIVE}/project/a/`);
    expect(finding?.data?.variants).toEqual([`${LIVE}/project/a/`, "http://example.test/project/a/"]);
  });

  it("samples only this site's pages when the sitemap also lists another domain", async () => {
    const own = Array.from({ length: 8 }, (_, i) => `/page-${i}/`);
    const other = Array.from({ length: 180 }, (_, i) => `https://other.test/f/post-${i}`);
    const site: Site = { "/sitemap.xml": urlset([...own.map((p) => LIVE + p), ...other]), "/": html("Hair salon in Newcastle | Salon") };
    for (const p of own) site[p] = html(`Salon treatment ${p}`);
    const r = await run(site, 15);
    expect(paths(r)).toEqual(["/", ...own]);
    expect(r.context.crawl.sitemapTotal).toBe(8);
    expect(r.context.crawl.hitMax).toBe(false);
    expect(r.context.sitemap.urlCount).toBe(188);
  });

  it("fetches exactly the addresses it was given on a re-check", async () => {
    running = await serve({ "/": html("Home"), "/a": html("A") });
    const urls = [`${LIVE}/a`, "http://example.test/a"];
    const r = await audit({ url: `${LIVE}/`, base: running.origin, urls });
    expect(r.context.pages.map((p) => p.requestedUrl).sort()).toEqual([...urls].sort());
  });

  it("tries the other spelling when the first cannot be reached", async () => {
    // The stale sitemap address drops the connection once; the home page links to the working one.
    const s = await serve({
      "/sitemap.xml": urlset(["http://example.test/about"]),
      "/": html("Home", [`${LIVE}/about`]),
      "/about": html("About us"),
    });
    running = s;
    const [handler] = s.server.listeners("request") as ((req: unknown, res: unknown) => void)[];
    s.server.removeAllListeners("request");
    let drops = 2; // first try and its retry
    s.server.on("request", (req, res) => {
      if (req.url === "/about" && drops-- > 0) return void req.socket.destroy();
      handler(req, res);
    });
    const r = await audit({ url: `${LIVE}/`, base: s.origin, max: 10 });
    expect(r.context.pages.filter((p) => p.requestedUrl.endsWith("/about")).map((p) => [p.requestedUrl, p.status])).toEqual([
      ["http://example.test/about", 0],
      [`${LIVE}/about`, 200],
    ]);
  });
});

describe("why only a page or two was seen", () => {
  it("says nothing when ordinary links show the site really has two pages", async () => {
    const r = await run({ "/": html("Dog groomer in Ely", ["/privacy"]), "/privacy": html("Privacy", ["/"]) });
    expect(r.context.pages).toHaveLength(2);
    expect(headlines(r).fewPages).toBeNull();
  });

  it("mentions scripts only when the pages have no links to follow", async () => {
    expect(headlines(await run({ "/": html("Cafe in Harrogate") })).fewPages).toContain("menu is built by scripts");
  });

  it("names the error when the site turned the checker away, and the clock when time ran out", async () => {
    const r = await run({ "/": { status: 403, body: "Forbidden" } });
    expect(headlines(r).fewPages).toContain("error 403");
    expect(headlines(r).fewPages).not.toContain("scripts");
    const slow = { ...r, context: { ...r.context, crawl: { ...r.context.crawl, timeLimitHit: "stopped at the 45s time limit" } } };
    expect(headlines(slow).fewPages).toContain("slow to answer");
  });
});
