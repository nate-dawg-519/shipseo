import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { allChecks, audit, type CrawlResult } from "../src/index.js";
import { badSite, goodSite } from "./fixtures/sites.js";
import { serve, type Running } from "./helpers/server.js";

const EXPECTED_ON_BAD = [
  "http.not-200",
  "http.redirect-chain",
  "title.missing",
  "title.duplicate",
  "title.length",
  "title.generic",
  "meta.description.missing",
  "meta.description.duplicate",
  "meta.description.length",
  "h1.missing",
  "h1.multiple",
  "canonical.missing",
  "canonical.relative",
  "canonical.mismatch",
  "robots.noindex-in-sitemap",
  "robots.blocked-in-sitemap",
  "robots.no-sitemap-directive",
  "sitemap.orphan",
  "links.broken-internal",
  "schema.invalid-json",
  "schema.missing-context",
  "schema.home-missing-org",
  "og.missing",
  "html.lang-missing",
  "html.viewport-missing",
  "html.thin-server-html",
  "images.alt-missing",
  "ai.bots-blocked",
  "ai.llms-txt-missing",
];

const COVERED_ELSEWHERE = ["sitemap.missing", "sitemap.invalid", "http.mixed-host"];

describe("bad fixture", () => {
  let site: Running;
  let result: CrawlResult;

  beforeAll(async () => {
    site = await serve(badSite);
    result = await audit({ url: site.origin + "/", max: 50 });
  }, 30000);
  afterAll(() => site.close());

  for (const id of EXPECTED_ON_BAD) {
    it(`fires ${id}`, () => {
      expect(result.findings.map((f) => f.id)).toContain(id);
    });
  }

  it("does not throw inside any check", () => {
    expect(result.findings.some((f) => f.id === "shipseo.check-error")).toBe(false);
  });

  it("attaches evidence, a recipe and a verify step to every finding", () => {
    for (const f of result.findings) {
      expect(f.evidence.length).toBeGreaterThan(10);
      expect(f.fix.recipe.length).toBeGreaterThan(10);
      expect(f.verify.length).toBeGreaterThan(5);
      expect(["critical", "high", "medium", "low"]).toContain(f.severity);
      expect(typeof f.fix.safe).toBe("boolean");
    }
  });

  it("marks the sitemap 404 as critical", () => {
    const f = result.findings.find((f) => f.id === "http.not-200" && f.url.endsWith("/missing/"));
    expect(f?.severity).toBe("critical");
  });

  it("records the full redirect chain", () => {
    const f = result.findings.find((f) => f.id === "http.redirect-chain");
    expect(f?.data?.chain).toHaveLength(3);
  });

  it("names the duplicate partner", () => {
    const f = result.findings.find((f) => f.id === "title.duplicate" && f.url.endsWith("/dup-a/"));
    expect((f?.data?.sharedWith as string[])[0]).toContain("/dup-b/");
  });

  it("lists the blocked bots", () => {
    const f = result.findings.find((f) => f.id === "ai.bots-blocked");
    expect(f?.data?.blocked).toEqual(["GPTBot", "PerplexityBot"]);
  });

  it("sorts critical first", () => {
    expect(result.findings[0].severity).toBe("critical");
  });

  it("every registered check has a fixture", () => {
    const covered = new Set([...EXPECTED_ON_BAD, ...COVERED_ELSEWHERE]);
    for (const c of allChecks) expect(covered.has(c.id), `${c.id} has no fixture`).toBe(true);
  });
});

describe("good fixture", () => {
  let site: Running;
  let result: CrawlResult;

  beforeAll(async () => {
    site = await serve(goodSite);
    result = await audit({ url: site.origin + "/", max: 50 });
  }, 30000);
  afterAll(() => site.close());

  it("produces no findings", () => {
    expect(result.findings.map((f) => `${f.id} ${f.url}: ${f.evidence}`)).toEqual([]);
  });

  it("crawled every sitemap URL", () => {
    expect(result.summary.pages).toBe(3);
  });
});

describe("edge cases", () => {
  it("sitemap.missing when there is no sitemap, and no orphan noise", async () => {
    const s = await serve({
      "/robots.txt": { body: "User-agent: *\nAllow: /\n" },
      "/": { body: "<html lang='en'><head><title>Only page, nothing else here</title></head><body><h1>x</h1></body></html>" },
    });
    try {
      const ids = (await audit({ url: s.origin + "/", max: 5 })).findings.map((f) => f.id);
      expect(ids).toContain("sitemap.missing");
      expect(ids).not.toContain("sitemap.orphan");
    } finally {
      await s.close();
    }
  });

  it("sitemap.invalid for a sitemap that is not XML", async () => {
    const s = await serve({
      "/robots.txt": { body: "User-agent: *\n" },
      "/sitemap.xml": { body: "this is not xml" },
      "/": { body: "<html><head><title>Only page, nothing else here</title></head><body></body></html>" },
    });
    try {
      expect((await audit({ url: s.origin + "/", max: 5 })).findings.map((f) => f.id)).toContain("sitemap.invalid");
    } finally {
      await s.close();
    }
  });

  it("http.mixed-host when internal links use another scheme", async () => {
    const s = await serve((origin) => ({
      "/": { body: `<html><head><title>Mixed host page for testing</title></head><body><a href="${origin.replace("http://", "https://")}/x">x</a></body></html>` },
    }));
    try {
      expect((await audit({ url: s.origin + "/", max: 5, timeoutMs: 1500 })).findings.map((f) => f.id)).toContain("http.mixed-host");
    } finally {
      await s.close();
    }
  }, 15000);

  it("ignores Cloudflare cdn-cgi links", async () => {
    const s = await serve({
      "/": { body: `<html><head><title>Page linking to cdn-cgi stuff</title></head><body><a href="/cdn-cgi/l/email-protection">mail</a></body></html>` },
    });
    try {
      const r = await audit({ url: s.origin + "/", max: 5 });
      expect(r.findings.map((f) => f.id)).not.toContain("links.broken-internal");
    } finally {
      await s.close();
    }
  });
});
