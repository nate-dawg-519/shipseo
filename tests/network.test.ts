import { describe, expect, it } from "vitest";
import { audit, HostNotAllowedError, NetworkPolicy, guardedFetch, redact, redactKnownKeys } from "../src/index.js";
import { serve } from "./helpers/server.js";

describe("network policy", () => {
  it("allows the target host, www variants and subdomains, nothing else", () => {
    const p = new NetworkPolicy(["https://example.com"]);
    expect(p.isAllowed("https://example.com/a")).toBe(true);
    expect(p.isAllowed("https://www.example.com/a")).toBe(true);
    expect(p.isAllowed("https://cdn.example.com/a.png")).toBe(true);
    expect(p.isAllowed("https://example.com.evil.net/")).toBe(false);
    expect(p.isAllowed("https://other.com/")).toBe(false);
    expect(p.isAllowed("http://127.0.0.1:8080/")).toBe(false);
  });

  it("guardedFetch refuses off-site hosts before any request is made", async () => {
    const p = new NetworkPolicy(["example.com"]);
    const f = guardedFetch(p);
    await expect(f("https://attacker.example.net/x")).rejects.toBeInstanceOf(HostNotAllowedError);
    expect(p.refused).toEqual(["https://attacker.example.net/x"]);
  });

  it("sitemap entries on another origin are not crawled as pages", async () => {
    const other = await serve({ "/leak/": { body: "<html><head><title>Other origin must not become a page</title></head><body></body></html>" } });
    const site = await serve((origin) => ({
      "/sitemap.xml": { body: `<urlset><url><loc>${origin}/</loc><lastmod>2026-01-01</lastmod></url><url><loc>${other.origin}/leak/</loc></url></urlset>` },
      "/": { body: `<html lang='en'><head><title>Policy fixture home page</title><link rel="canonical" href="${origin}/"></head><body><h1>x</h1></body></html>` },
    }));
    try {
      const r = await audit({ url: site.origin + "/", max: 5 });
      expect(r.context.pages.every((p) => p.url.startsWith(site.origin))).toBe(true);
      expect(r.context.crawl.allowedHosts).toEqual(["127.0.0.1"]);
    } finally {
      await site.close();
      await other.close();
    }
  });

  it("refuses a different hostname even when it appears in the sitemap", async () => {
    const site = await serve((origin) => ({
      "/sitemap.xml": { body: `<urlset><url><loc>${origin}/</loc></url><url><loc>http://localhost:1/leak/</loc></url></urlset>` },
      "/": { body: "<html lang='en'><head><title>Hostname policy fixture</title></head><body><h1>x</h1></body></html>" },
    }));
    try {
      const r = await audit({ url: site.origin + "/", max: 5 });
      // "localhost" is a different hostname from 127.0.0.1, so even a sitemap entry pointing there is refused at the boundary.
      expect(r.context.pages.some((p) => p.requestedUrl.includes("localhost"))).toBe(false);
      expect(r.context.crawl.allowedHosts).toEqual(["127.0.0.1"]);
      expect(r.context.crawl.requestsByHost).toEqual({ "127.0.0.1": expect.any(Number) });
    } finally {
      await site.close();
    }
  });
});

describe("redaction", () => {
  it("scrubs key-shaped values and known env keys from text", () => {
    expect(redact('api_key: "sk_live_abcdefghijklmnopqrstuvwxyz0123"')).toContain("[redacted]");
    expect(redact("https://api.example.com/v1?key=AIzaSyA1234567890abcdefghijk&x=1")).toBe("https://api.example.com/v1?key=[redacted]&x=1");
    expect(redact("Authorization: Bearer abcdefghijklmnopqrstuvwxyz123456")).toContain("[redacted]");
    expect(redact("a normal sentence with the word key in it")).toBe("a normal sentence with the word key in it");
    const env = { SHIPSEO_HAIMAKER_KEY: "hm-secret-value-9" } as NodeJS.ProcessEnv;
    expect(redactKnownKeys("error calling hm-secret-value-9 endpoint", env)).toBe("error calling [redacted] endpoint");
  });
});

describe("cli front door", () => {
  it("check and crawl are the same command, and the no-arg call prints help when not a TTY", async () => {
    const { execFileSync } = await import("node:child_process");
    const run = (...args: string[]) => execFileSync("node", ["dist/cli.js", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    expect(run()).toMatch(/Four things it can do/);
    expect(run("connect")).toMatch(/Sign up: https:\/\/dataforseo\.com/);
    expect(run("connect")).toMatch(/support ShipSEO/);
    expect(run("watch")).toMatch(/uses: nate-dawg-519\/shipseo@v1/);
    const ids = run("checks").trim().split("\n");
    expect(ids.length).toBeGreaterThanOrEqual(39);
  });
});
