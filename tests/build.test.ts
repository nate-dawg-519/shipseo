import { describe, expect, it } from "vitest";
import * as cheerio from "cheerio";
import { appendLiveLog, audit, describeBuild, diff, elementFor, elementHashes, liveCheckRow, LIVE_LOG_HEADER, readBuild, renderDiff, renderReport, sameBuild } from "../src/index.js";
import { serve } from "./helpers/server.js";

const page = (head = "", body = "<h1>Hi</h1>") => `<!doctype html><html lang="en"><head><title>Home page for a test</title>${head}</head><body>${body}</body></html>`;

describe("readBuild", () => {
  it("prefers a build header", () => {
    const h = new Headers({ "x-commit": "a1b2c3d", "x-version": "2.0.0" });
    expect(readBuild(h, page('<meta name="build-id" content="zzz">'), "https://x.test/")).toMatchObject({ id: "a1b2c3d", source: "header x-commit" });
  });

  it("reads a meta tag when there is no header", () => {
    expect(readBuild(null, page('<meta name="Commit" content="9f8e7d6">'), "https://x.test/")).toMatchObject({ id: "9f8e7d6", source: "meta commit" });
  });

  it("reads the Next.js build id from page data or asset paths", () => {
    const data = page("", '<script id="__NEXT_DATA__" type="application/json">{"props":{},"buildId":"Xy12_abc"}</script>');
    expect(readBuild(null, data, "https://x.test/")).toMatchObject({ id: "Xy12_abc", source: "Next.js buildId" });
    const app = page('<script src="/_next/static/Qw34Er56Ty/_buildManifest.js" defer></script>');
    expect(readBuild(null, app, "https://x.test/")).toMatchObject({ id: "Qw34Er56Ty", source: "Next.js buildId" });
  });

  it("ignores prose and over-long values", () => {
    expect(readBuild(null, page('<meta name="version" content="the latest one">'), "https://x.test/").id).toBeUndefined();
    expect(readBuild(new Headers({ "x-build": "a".repeat(81) }), page(), "https://x.test/").id).toBeUndefined();
  });

  it("fingerprints the site's own scripts and stylesheets, not third-party ones", () => {
    const a = readBuild(null, page('<script src="/assets/app.1111.js"></script><link rel="stylesheet" href="/assets/app.aaaa.css"><script src="https://cdn.other.test/x.js"></script>'), "https://x.test/");
    const sameOrder = readBuild(null, page('<link rel="stylesheet" href="/assets/app.aaaa.css"><script src="/assets/app.1111.js"></script>'), "https://x.test/");
    const next = readBuild(null, page('<script src="/assets/app.2222.js"></script><link rel="stylesheet" href="/assets/app.aaaa.css">'), "https://x.test/");
    expect(a.assetCount).toBe(2);
    expect(a.assets).toMatch(/^[0-9a-f]{12}$/);
    expect(sameOrder.assets).toBe(a.assets);
    expect(next.assets).not.toBe(a.assets);
    expect(sameBuild(a, next)).toBe(false);
    expect(sameBuild(a, sameOrder)).toBe(true);
    expect(sameBuild({}, a)).toBeUndefined();
    expect(describeBuild(a)).toMatch(/fingerprint of 2 script and stylesheet URLs/);
  });
});

describe("asset fingerprint and touched elements", () => {
  it("ignores cache-busting query strings", () => {
    const a = readBuild(null, page('<link rel="stylesheet" href="/wp/style.css?ver=6.4"><script src="/wp/app.js?v=1"></script>'), "https://x.test/");
    const b = readBuild(null, page('<link rel="stylesheet" href="/wp/style.css?ver=6.5"><script src="/wp/app.js?v=2"></script>'), "https://x.test/");
    expect(b.assets).toBe(a.assets);
  });

  it("does not count a template reformat as a change", () => {
    const a = elementHashes(cheerio.load(page('<meta name="description" content="Hello  there"><meta property="og:title" content="A"><meta property="og:image" content="/x.png"><script type="application/ld+json">{"@type":"Plumber","name":"Bob"}</script>')));
    const b = elementHashes(cheerio.load(page("<META CONTENT='Hello there' NAME=description>\n<meta content=\"/x.png\" property=\"og:image\"/>\n<meta property=og:title content=A>\n<script type=\"application/ld+json\">{\n  \"name\": \"Bob\",\n  \"@type\": \"Plumber\"\n}</script>")));
    expect(b.description).toBe(a.description);
    expect(b.og).toBe(a.og);
    expect(b.jsonld).toBe(a.jsonld);
    const edited = elementHashes(cheerio.load(page('<meta name="description" content="Hello there, now edited">')));
    expect(edited.description).not.toBe(a.description);
  });

  it("hashes each element a fix touches, and only that element moves", () => {
    const before = elementHashes(cheerio.load(page('<meta name="description" content="Old">  <script src="/x.js"></script>')));
    const after = elementHashes(cheerio.load(page('<meta   name="description" content="New"><script src="/y.js"></script>')));
    const spaced = elementHashes(cheerio.load(page('<meta name="description"    content="Old">')));
    expect(before.description).not.toBe(after.description);
    expect(before.title).toBe(after.title);
    expect(spaced.description).toBe(before.description);
    expect(before.canonical).toBe("e1:absent");
    expect(before.description).toMatch(/^e1:[0-9a-f]{10}$/);
    expect(elementFor("meta.description.missing")).toBe("description");
    expect(elementFor("schema.product-incomplete")).toBe("jsonld");
    expect(elementFor("sitemap.missing")).toBeUndefined();
  });
});

describe("live-check log", () => {
  const fake = (runId: string, fixed: number) =>
    [{ context: { runId, startedAt: "2026-12-21T14:00:00.000Z", build: { id: "abc" } } } as never, { fixed: new Array(fixed), stillOpen: [], new: [] } as never] as const;

  it("only ever appends, and never adds the same run twice", () => {
    const [a1, d1] = fake("20261221T140000Z-aaaa", 3);
    const first = appendLiveLog(null, a1, d1);
    expect(first.text.startsWith(LIVE_LOG_HEADER)).toBe(true);
    const [a2, d2] = fake("20261221T150000Z-bbbb", 0);
    const second = appendLiveLog(first.text, a2, d2);
    expect(second.added).toBe(true);
    // The earlier passing row is still there, word for word.
    expect(second.text.startsWith(first.text)).toBe(true);
    expect(second.text.trim().split("\n")).toHaveLength(4);
    expect(appendLiveLog(second.text, a2, d2)).toEqual({ text: second.text, added: false, append: "" });
    // What is written to disk is only the new row on the end.
    expect(first.text + second.append).toBe(second.text);
  });
});

describe("build and time in the live check", () => {
  const site = (commit: string, fixed: boolean) => ({
    "/": { headers: { "x-commit": commit }, body: page('<script src="/assets/app.1a2b.js" defer></script>' + (fixed ? '<meta name="description" content="A plain test page that now has a proper description for search results.">' : ""), '<h1>Hi</h1><a href="/about/">About</a>') },
    "/about/": { headers: { "x-commit": commit }, body: page('<meta name="description" content="About this small test site, written to be long enough for the check.">', "<h1>About</h1>") },
  });

  it("records when each run started and which build answered", async () => {
    const s = await serve(site("abc1234", false));
    try {
      const r = await audit({ url: s.origin + "/", max: 5 });
      expect(r.context.build).toMatchObject({ id: "abc1234", source: "header x-commit", assetCount: 1 });
      expect(Date.parse(r.context.startedAt)).toBeLessThanOrEqual(Date.parse(r.context.finishedAt!));
      expect(renderReport(r)).toContain("Build checked: `abc1234` (header x-commit)");
    } finally {
      await s.close();
    }
  }, 20000);

  it("says 'not deployed yet' when the live build has not changed", async () => {
    const s = await serve(site("abc1234", false));
    try {
      const before = await audit({ url: s.origin + "/", max: 5 });
      const after = await audit({ url: s.origin + "/", max: 5, urls: before.context.pages.map((p) => p.url) });
      const d = diff(before, after);
      expect(d.sameBuild).toBe(true);
      const md = renderDiff(before, after, d);
      expect(md).toContain("| Run | Checked at (UTC) | Site fetched | Build |");
      expect(md).toContain("Same build as the baseline");
      expect(md).toContain("Row for the PR's live-check log");
      expect(liveCheckRow(after, d)).toMatch(/^\| `\d{8}T\d{6}Z-[0-9a-f]{4}` \| \d{4}-\d\d-\d\d \d\d:\d\d:\d\d \| `abc1234` \| \d+ fixed, \d+ still open, \d+ new \| .+ \|$/);
      expect(after.context.runId).not.toBe(before.context.runId);
    } finally {
      await s.close();
    }
  }, 20000);

  it("says a new build did not keep the fix when something is still open", async () => {
    const routes = site("abc1234", false);
    const s = await serve(routes);
    try {
      const before = await audit({ url: s.origin + "/", max: 5 });
      expect(before.findings.some((f) => f.id.startsWith("meta.description"))).toBe(true);
      // A new deploy that still lacks the fix.
      for (const r of Object.values(routes)) r.headers = { "x-commit": "def5678" };
      const after = await audit({ url: s.origin + "/", max: 5, urls: before.context.pages.map((p) => p.url) });
      const d = diff(before, after);
      expect(d.sameBuild).toBe(false);
      expect(d.stillOpen.length).toBeGreaterThan(0);
      expect(renderDiff(before, after, d)).toContain("New build since the baseline");
      expect(liveCheckRow(after, d)).toContain("`def5678`");
      const md = renderDiff(before, after, d);
      expect(md).toContain("| Check | URL | Element | Since the baseline |");
      expect(after.context.elementHashing).toMatchObject({ version: "e1", selectors: { description: 'meta[name="description" i]' } });
      // A baseline hashed by another method is never compared as if it were the same.
      const home = before.context.pages.find((p) => p.url === s.origin + "/")!;
      home.elements = { ...home.elements, description: "e0:0000000000" };
      expect(renderDiff(before, after, diff(before, after))).toContain("not comparable: hashed by different ShipSEO methods (e0, e1)");
      expect(md).toMatch(/meta\.description\.missing` \| `\/` \| description \| unchanged since the baseline/);
    } finally {
      await s.close();
    }
  }, 20000);

  it("does not claim 'not deployed' for a local build", async () => {
    const live = await serve(site("abc1234", false));
    const local = await serve(site("abc1234", true));
    try {
      const before = await audit({ url: live.origin + "/", max: 5 });
      const after = await audit({ url: live.origin + "/", base: local.origin, urls: before.context.pages.map((p) => p.url), max: 5 });
      const md = renderDiff(before, after, diff(before, after));
      expect(md).not.toContain("Same build as the baseline");
      expect(md).not.toContain("Row for the PR's live-check log");
    } finally {
      await live.close();
      await local.close();
    }
  }, 20000);
});
