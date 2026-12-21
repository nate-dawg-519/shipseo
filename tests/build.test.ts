import { describe, expect, it } from "vitest";
import { audit, describeBuild, diff, liveCheckRow, readBuild, renderDiff, renderReport, sameBuild } from "../src/index.js";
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
      expect(liveCheckRow(after, d)).toMatch(/^\| \d{4}-\d\d-\d\d \d\d:\d\d:\d\d \| `abc1234` \| \d+ fixed, \d+ still open, \d+ new \|$/);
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
