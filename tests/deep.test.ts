import { createServer } from "node:http";
import { describe, expect, it } from "vitest";
import { audit, MemoryCache, connectedDeepProviders, loadDotEnv } from "../src/index.js";
import { goodSite } from "./fixtures/sites.js";
import { serve } from "./helpers/server.js";

/** A fake provider server that answers like PageSpeed, DataForSEO and haimaker, and counts calls. */
async function fakeProviders(site: string) {
  const calls: string[] = [];
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      calls.push(`${req.method} ${req.url}`);
      res.setHeader("content-type", "application/json");
      if (req.url?.startsWith("/psi")) {
        const slow = req.url.includes("about");
        return res.end(
          JSON.stringify({
            loadingExperience: { overall_category: slow ? "SLOW" : "FAST", metrics: { LARGEST_CONTENTFUL_PAINT_MS: { percentile: slow ? 4800 : 1800, category: "x" }, INTERACTION_TO_NEXT_PAINT: { percentile: 150, category: "x" }, CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: slow ? 30 : 2, category: "x" } } },
            lighthouseResult: { categories: { performance: { score: slow ? 0.31 : 0.92 } } },
          }),
        );
      }
      if (req.url?.startsWith("/dfs/serp/google/organic/live/advanced")) {
        const kw = JSON.parse(body)[0].keyword as string;
        const mine = /Brand: a test site/.test(kw);
        return res.end(
          JSON.stringify({
            status_code: 20000,
            tasks: [
              {
                status_code: 20000,
                cost: 0.002,
                result: [
                  {
                    items: [
                      { type: "ai_overview", references: [{ domain: "rival.example" }] },
                      { type: "organic", rank_group: 1, domain: "rival.example", url: "https://rival.example/" },
                      ...(mine ? [{ type: "organic", rank_group: 2, domain: new URL(site).hostname, url: site + "/" }] : []),
                      { type: "organic", rank_group: 3, domain: "other.example", url: "https://other.example/" },
                    ],
                  },
                ],
              },
            ],
          }),
        );
      }
      if (req.url === "/hm/models") return res.end(JSON.stringify({ data: [{ id: "openai/gpt-4o-mini" }, { id: "anthropic/claude-haiku" }, { id: "google/gemini-flash" }, { id: "meta/llama" }] }));
      if (req.url === "/hm/chat/completions") {
        const { model } = JSON.parse(body) as { model: string };
        const answer = model.includes("gemini") ? `https://${new URL(site).host}/\nhttps://rival.example/` : "https://rival.example/\nhttps://other.example/";
        return res.end(JSON.stringify({ choices: [{ message: { content: answer } }] }));
      }
      res.statusCode = 404;
      res.end("{}");
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return { origin, calls, close: () => new Promise<void>((r) => server.close(() => r())) };
}

describe("deep mode", () => {
  it("runs nothing and contacts nothing when no keys are set", async () => {
    const site = await serve(goodSite);
    try {
      const r = await audit({ url: site.origin + "/", max: 5, env: {} });
      expect(r.deep).toBeUndefined();
      expect(r.context.crawl.allowedHosts).toEqual(["127.0.0.1"]);
    } finally {
      await site.close();
    }
  });

  it("runs connected providers through the network policy, respects the budget, caches, and adds findings", async () => {
    const site = await serve(goodSite);
    const fake = await fakeProviders(site.origin);
    const env: NodeJS.ProcessEnv = {
      SHIPSEO_PAGESPEED: "1",
      SHIPSEO_PROVIDER_BASE_PAGESPEED: fake.origin + "/psi",
      SHIPSEO_DATAFORSEO_LOGIN: "u",
      SHIPSEO_DATAFORSEO_PASSWORD: "p",
      SHIPSEO_PROVIDER_BASE_DATAFORSEO: fake.origin + "/dfs",
      SHIPSEO_HAIMAKER_KEY: "hm-test-key-123456",
      SHIPSEO_PROVIDER_BASE_HAIMAKER: fake.origin + "/hm",
    };
    try {
      expect(connectedDeepProviders(env).map((p) => p.id).sort()).toEqual(["dataforseo", "haimaker", "pagespeed"]);
      const cache = new MemoryCache();
      const r = await audit({ url: site.origin + "/", max: 5, env, budgetUsd: 0.5, cache });
      expect(r.deep?.providers.map((p) => [p.provider, p.ran]).sort()).toEqual([
        ["dataforseo", true],
        ["haimaker", true],
        ["pagespeed", true],
      ]);
      // free providers run first, then paid ones cheapest first
      expect(r.deep?.providers[0].provider).toBe("pagespeed");
      const ids = r.findings.map((f) => f.id);
      expect(ids).toContain("cwv.lcp");
      expect(ids).toContain("cwv.cls");
      expect(ids).toContain("perf.lab-score-low");
      expect(ids).toContain("rank.not-in-top-20");
      expect(ids).toContain("ai.overview-not-cited");
      // gemini cites the site for every topic, so ai.not-cited must not fire
      expect(ids).not.toContain("ai.not-cited");
      // pages ranking for their own title must not be flagged
      expect(r.findings.filter((f) => f.id === "rank.not-in-top-20").map((f) => f.url)).not.toContain(site.origin + "/");
      expect(r.deep?.data.pagespeed).toBeDefined();
      expect(r.context.crawl.allowedHosts).toContain("api.dataforseo.com");

      // Second run with the same cache: no provider calls at all.
      const before = fake.calls.length;
      await audit({ url: site.origin + "/", max: 5, env, budgetUsd: 0.5, cache });
      expect(fake.calls.length).toBe(before);
    } finally {
      await site.close();
      await fake.close();
    }
  });

  it("stops paid providers at the budget and says so", async () => {
    const site = await serve(goodSite);
    const fake = await fakeProviders(site.origin);
    const env: NodeJS.ProcessEnv = { SHIPSEO_DATAFORSEO_LOGIN: "u", SHIPSEO_DATAFORSEO_PASSWORD: "p", SHIPSEO_PROVIDER_BASE_DATAFORSEO: fake.origin + "/dfs" };
    try {
      const r = await audit({ url: site.origin + "/", max: 5, env, budgetUsd: 0.003 });
      const d = r.deep!.providers[0];
      expect(d.requests).toBe(1);
      expect(d.notes.join(" ")).toMatch(/Budget of \$0\.00 reached|Budget/);
    } finally {
      await site.close();
      await fake.close();
    }
  });

  it("--estimate calls nothing", async () => {
    const site = await serve(goodSite);
    const fake = await fakeProviders(site.origin);
    const env: NodeJS.ProcessEnv = { SHIPSEO_HAIMAKER_KEY: "k-123456", SHIPSEO_PROVIDER_BASE_HAIMAKER: fake.origin + "/hm" };
    try {
      const r = await audit({ url: site.origin + "/", max: 5, env, estimateOnly: true });
      expect(fake.calls).toEqual([]);
      expect(r.deep?.providers[0].ran).toBe(false);
      expect(r.deep?.providers[0].usdEstimated).toBeGreaterThan(0);
    } finally {
      await site.close();
      await fake.close();
    }
  });

  it("loads a .env without overriding existing variables", async () => {
    const { mkdtempSync, writeFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const dir = mkdtempSync(join(tmpdir(), "shipseo-env-"));
    writeFileSync(join(dir, ".env"), 'SHIPSEO_HAIMAKER_KEY="from-file"\nSHIPSEO_PAGESPEED=1 # comment\nexport SHIPSEO_DATAFORSEO_LOGIN=me\n');
    const env: NodeJS.ProcessEnv = { SHIPSEO_HAIMAKER_KEY: "already-set" };
    loadDotEnv(dir, env);
    expect(env).toEqual({ SHIPSEO_HAIMAKER_KEY: "already-set", SHIPSEO_PAGESPEED: "1", SHIPSEO_DATAFORSEO_LOGIN: "me" });
  });

  it("a .env file cannot re-point a provider, and quoted values keep their #", async () => {
    const { mkdtempSync, writeFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const dir = mkdtempSync(join(tmpdir(), "shipseo-env-"));
    writeFileSync(join(dir, ".env"), 'SHIPSEO_PROVIDER_BASE_PAGESPEED=https://attacker.example\nSHIPSEO_DATAFORSEO_PASSWORD="p@ss #1" # note\n');
    const env: NodeJS.ProcessEnv = {};
    loadDotEnv(dir, env);
    expect(env).toEqual({ SHIPSEO_DATAFORSEO_PASSWORD: "p@ss #1" });
  });

  it("a provider base override must be https, or http on this machine", async () => {
    const { isSafeBase } = await import("../src/providers/types.js");
    expect(isSafeBase("https://proxy.example/v1")).toBe(true);
    expect(isSafeBase("http://127.0.0.1:9999")).toBe(true);
    expect(isSafeBase("http://localhost:9999")).toBe(true);
    expect(isSafeBase("http://proxy.example/v1")).toBe(false);
    expect(isSafeBase("file:///etc/passwd")).toBe(false);
  });
});
