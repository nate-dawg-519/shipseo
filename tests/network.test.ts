import { describe, expect, it } from "vitest";
import { audit, HostNotAllowedError, NetworkPolicy, PrivateAddressError, guardedFetch, isInternalAddress, redact, redactKnownKeys } from "../src/index.js";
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

  it("a link or sitemap URL that redirects off-site is a redirect, not a broken link, and the other host is never contacted", async () => {
    // "localhost" is off-policy for a 127.0.0.1 site. Nothing listens on port 1, so if the crawler ever follows the hop it will show as status 0.
    const site = await serve((origin) => ({
      "/sitemap.xml": { body: `<urlset><url><loc>${origin}/</loc></url><url><loc>${origin}/legal/pds</loc></url></urlset>` },
      "/": { body: `<html lang='en'><head><title>Off-site redirect fixture home</title></head><body><h1>x</h1><a href="/chat">chat</a><a href="/gone">gone</a></body></html>` },
      "/chat": { status: 302, headers: { location: "http://localhost:1/invite/abc" } },
      "/legal/pds": { status: 301, headers: { location: "http://localhost:1/doc.pdf" } },
    }));
    try {
      const r = await audit({ url: site.origin + "/", max: 5 });
      expect(r.context.linkStatus[site.origin + "/chat"]).toBe(302);
      expect(r.context.linkStatus[site.origin + "/gone"]).toBe(404);
      const broken = r.findings.find((f) => f.id === "links.broken-internal");
      expect(broken?.evidence).toContain("/gone");
      expect(broken?.evidence).not.toContain("/chat");
      expect(r.findings.some((f) => f.id === "links.redirected-internal")).toBe(false);
      expect(r.findings.some((f) => f.id === "http.not-200" && f.url.includes("/legal/pds"))).toBe(false);
      expect(r.context.crawl.offsiteRedirects).toBe(2);
      expect(r.context.crawl.allowedHosts).toEqual(["127.0.0.1"]);
      expect(Object.keys(r.context.crawl.requestsByHost ?? {})).toEqual(["127.0.0.1"]);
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

  it("leaves URL slugs and JSON maps alone, and keeps JSON valid", () => {
    // Every one of these came from a real crawl.
    const slugs = [
      "https://www.squarespace.com/press-releases/2016/2/3/keegan-michael-key-joins-squarespace",
      "https://stripe.com/resources/more/starting-a-business-key-steps-and-considerations",
      "https://university.webflow.com/glossary/adobe-fonts-api-token",
      "https://example.com/blog/secret-santa-generator-for-remote-teams",
      "https://ghost.org/images/integrations/token-management.webp",
    ];
    for (const u of slugs) expect(redact(u)).toBe(u);
    const result = {
      linkStatus: { "https://university.webflow.com/glossary/adobe-fonts-api-token": 200, "https://example.com/token": 404 },
      evidence: 'Title "API key management | Docs" is shared by 7 pages',
      leaked: "x-api-key: AKIAIOSFODNN7EXAMPLE12",
    };
    const scrubbed = redact(JSON.stringify(result, null, 2));
    const parsed = JSON.parse(scrubbed);
    expect(parsed.linkStatus["https://university.webflow.com/glossary/adobe-fonts-api-token"]).toBe(200);
    expect(parsed.evidence).toBe(result.evidence);
    expect(parsed.leaked).toBe("x-api-key: [redacted]");
    expect(redact("Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc123")).toContain("[redacted]");
    expect(redact('"password": "hunter2"')).toBe('"password": "hunter2"'); // too short to be a credential we can tell apart from a word
    expect(redact('"password": "c0rrect-h0rse-battery-staple"')).toBe('"password": "[redacted]"');
  });
});

describe("cli front door", () => {
  it("check and crawl are the same command, and the no-arg call prints help when not a TTY", async () => {
    const { execFileSync } = await import("node:child_process");
    const run = (...args: string[]) => execFileSync("node", ["dist/cli.js", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    expect(run()).toMatch(/Four things it can do/);
    expect(run("connect")).toMatch(/Sign up: https:\/\/dataforseo\.com/);
    expect(run("connect")).toMatch(/support ShipSEO/);
    expect(run("watch")).toMatch(/uses: nate-dawg-519\/shipseo@v\d+\.\d+\.\d+/);
    const ids = run("checks").trim().split("\n");
    expect(ids.length).toBeGreaterThanOrEqual(39);
  });
});

describe("awkward servers", () => {
  it("reads a page whose response headers exceed Node's 16 KB fetch limit", async () => {
    const site = await serve({
      "/": {
        headers: { "content-security-policy": "default-src 'self' " + Array.from({ length: 700 }, (_, i) => `https://cdn${i}.example.com`).join(" ") },
        body: "<html lang='en'><head><title>Big header page that must still be read</title></head><body><h1>x</h1></body></html>",
      },
    });
    try {
      const r = await audit({ url: site.origin + "/", max: 2 });
      const home = r.context.pages.find((p) => p.url === site.origin + "/");
      expect(home?.status).toBe(200);
      expect(home?.title).toContain("Big header page");
    } finally {
      await site.close();
    }
  });

  it("follows a sitemap that redirects to another host, for the sitemap only, and lists that host", async () => {
    // The CDN is the same server reached as "localhost", which the 127.0.0.1 policy would otherwise refuse.
    const site = await serve((origin) => {
      const cdn = origin.replace("127.0.0.1", "localhost");
      return {
        "/robots.txt": { body: `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n` },
        "/sitemap.xml": { status: 302, headers: { location: `${cdn}/cdn/sitemap.xml` } },
        "/cdn/sitemap.xml": { body: `<urlset><url><loc>${origin}/</loc></url><url><loc>${origin}/about/</loc></url></urlset>` },
        "/": { body: "<html lang='en'><head><title>Off-site sitemap fixture home</title></head><body><h1>x</h1></body></html>" },
        "/about/": { body: "<html lang='en'><head><title>Off-site sitemap fixture about</title></head><body><h1>x</h1></body></html>" },
      };
    });
    try {
      // The "CDN" is localhost, an internal address; allowPrivate stands in for a real public CDN here.
      const r = await audit({ url: site.origin + "/", max: 5, policy: new NetworkPolicy([], { allowPrivate: true }) });
      expect(r.context.sitemap.found).toBe(true);
      expect(r.context.sitemap.urlCount).toBe(2);
      expect(r.findings.some((f) => f.id === "sitemap.missing")).toBe(false);
      expect(r.context.crawl.allowedHosts.sort()).toEqual(["127.0.0.1", "localhost"]);
      // Pages are still only ever fetched from the site itself.
      expect(r.context.pages.every((p) => p.url.startsWith(site.origin))).toBe(true);
    } finally {
      await site.close();
    }
  });
});

describe("internal addresses", () => {
  it("knows which addresses are not on the public internet", () => {
    for (const a of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1", "[::1]"])
      expect(isInternalAddress(a), a).toBe(true);
    for (const a of ["8.8.8.8", "1.1.1.1", "2606:4700:4700::1111", "172.32.0.1", "example.com"]) expect(isInternalAddress(a), a).toBe(false);
  });

  it("refuses an allowed host that is an internal address the user did not name, and allows one they did", async () => {
    const p = new NetworkPolicy(["169.254.169.254"]);
    await expect(guardedFetch(p)("http://169.254.169.254/latest/meta-data/")).rejects.toBeInstanceOf(PrivateAddressError);
    const named = new NetworkPolicy();
    named.trust("http://127.0.0.1:1/");
    // Trusted, so it gets past the guard and fails only because nothing listens on port 1.
    await expect(guardedFetch(named)("http://127.0.0.1:1/")).rejects.not.toBeInstanceOf(HostNotAllowedError);
  });

  it("a robots.txt Sitemap line pointing at an internal host is refused, never fetched", async () => {
    let internalHits = 0;
    const internal = await serve({ "/admin": { body: "<urlset></urlset>" } }, () => internalHits++);
    const site = await serve({
      "/robots.txt": { body: `User-agent: *\nAllow: /\nSitemap: ${internal.origin.replace("127.0.0.1", "localhost")}/admin\n` },
      "/": { body: "<html lang='en'><head><title>Internal sitemap fixture home</title></head><body><h1>x</h1></body></html>" },
    });
    try {
      const r = await audit({ url: site.origin + "/", max: 3 });
      expect(internalHits).toBe(0);
      expect(r.context.crawl.refusedRequests).toBeGreaterThan(0);
      expect(Object.keys(r.context.crawl.requestsByHost ?? {})).toEqual(["127.0.0.1"]);
    } finally {
      await site.close();
      await internal.close();
    }
  });

  it("an off-site sitemap host serves sitemaps only, never pages", () => {
    const p = new NetworkPolicy(["example.com"]);
    const s = p.scopedTo("https://cdn.example.net/sitemap.xml");
    expect(s.isAllowed("https://cdn.example.net/sitemap.xml")).toBe(true);
    expect(p.isAllowed("https://cdn.example.net/page")).toBe(false);
    expect(p.allowed()).toEqual(["example.com"]); // listed only once contacted
    s.count("https://cdn.example.net/sitemap.xml");
    expect(p.allowed()).toEqual(["cdn.example.net", "example.com"]);
  });
});

describe("robots.txt during discovery", () => {
  const fixture = () =>
    serve({
      "/robots.txt": { body: "User-agent: *\nDisallow: /private\n" },
      "/": { body: "<html lang='en'><head><title>Robots discovery fixture home</title></head><body><h1>x</h1><a href='/private/a'>p</a><a href='/open/'>o</a></body></html>" },
      "/open/": { body: "<html lang='en'><head><title>Robots discovery fixture open page</title></head><body><h1>x</h1></body></html>" },
    }, (path) => hits.push(path));
  let hits: string[] = [];

  it("skips disallowed URLs and says how many in the report", async () => {
    hits = [];
    const site = await fixture();
    try {
      const r = await audit({ url: site.origin + "/", max: 10 });
      expect(hits.some((h) => h.startsWith("/private"))).toBe(false);
      expect(hits).toContain("/open/");
      expect(r.context.crawl.robotsSkipped).toBe(1);
    } finally {
      await site.close();
    }
  });

  it("fetches them with ignoreRobots, for owners checking their own site", async () => {
    hits = [];
    const site = await fixture();
    try {
      const r = await audit({ url: site.origin + "/", max: 10, ignoreRobots: true });
      expect(hits).toContain("/private/a");
      expect(r.context.crawl.robotsSkipped).toBe(0);
    } finally {
      await site.close();
    }
  });
});

describe("cli numbers", () => {
  it("rejects a non-numeric or zero --max and --concurrency instead of writing an empty report", async () => {
    const { spawnSync } = await import("node:child_process");
    for (const args of [["--max", "abc"], ["--concurrency", "0"], ["--delay", "-5"], ["--budget", "lots"]]) {
      const r = spawnSync("node", ["dist/cli.js", "check", "http://127.0.0.1:1/", "--json", ...args], { encoding: "utf8" });
      expect(r.status, args.join(" ")).toBe(1);
      expect(r.stderr).toMatch(/must be/);
    }
  });
});

