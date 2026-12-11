import { createServer } from "node:http";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { audit, MemoryCache, parseCsv, rowsFromCsv, unzip, readGscExport, recordRun, readHistory, renderReport, renderTimeline, trendBetween, snapshotOf } from "../src/index.js";
import type { CrawlResult } from "../src/index.js";
import { goodSite } from "./fixtures/sites.js";
import { page, serve } from "./helpers/server.js";

// ---------- helpers ----------

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (b: Buffer) => {
  let c = 0xffffffff;
  for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/** Build a zip like Search Console's export: deflated entries, central directory, EOCD. */
function makeZip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = Buffer.from(text, "utf8");
    const comp = deflateRawSync(data);
    const nameB = Buffer.from(name);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(crc32(data), 14);
    lh.writeUInt32LE(comp.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(nameB.length, 26);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(crc32(data), 16);
    ch.writeUInt32LE(comp.length, 20);
    ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nameB.length, 28);
    ch.writeUInt32LE(offset, 42);
    locals.push(lh, nameB, comp);
    centrals.push(ch, nameB);
    offset += 30 + nameB.length + comp.length;
  }
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(Object.keys(files).length, 8);
  eocd.writeUInt16LE(Object.keys(files).length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, eocd]);
}

async function fakeApi(handler: (url: string, body: string, headers: Record<string, string | string[] | undefined>) => { status?: number; json: unknown }) {
  const calls: string[] = [];
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      calls.push(`${req.method} ${req.url}`);
      const r = handler(req.url ?? "", body, req.headers);
      res.writeHead(r.status ?? 200, { "content-type": "application/json" });
      res.end(JSON.stringify(r.json));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return { origin, calls, close: () => new Promise<void>((r) => server.close(() => r())) };
}

const date = (s: string) => {
  const [year, month, day] = s.split("-").map(Number);
  return { year, month, day };
};

// ---------- CSV and zip ----------

describe("Search Console export reading", () => {
  it("parses quoted CSV, percent CTR and thousands separators", () => {
    expect(parseCsv('a,"b, c","d ""q"""\r\n1,2,3\n')).toEqual([
      ["a", "b, c", 'd "q"'],
      ["1", "2", "3"],
    ]);
    const rows = rowsFromCsv('﻿Top pages,Clicks,Impressions,CTR,Position\nhttps://x.com/a,"1,204",50000,2.41%,4.3\n');
    expect(rows).toEqual([{ key: "https://x.com/a", clicks: 1204, impressions: 50000, ctr: 0.0241, position: 4.3 }]);
  });

  it("rejects a CSV that is not a Search Console export", () => {
    expect(() => rowsFromCsv("name,age\nx,1\n")).toThrow(/Clicks and Impressions/);
  });

  it("reads the zip as downloaded, including the date range", () => {
    const dir = mkdtempSync(join(tmpdir(), "gsc-"));
    const zip = join(dir, "export.zip");
    writeFileSync(
      zip,
      makeZip({
        "Queries.csv": "Top queries,Clicks,Impressions,CTR,Position\nbrand,10,100,10%,1.2\n",
        "Pages.csv": "Top pages,Clicks,Impressions,CTR,Position\nhttps://x.com/,10,100,10%,1.2\n",
        "Dates.csv": "Date,Clicks,Impressions,CTR,Position\n2026-11-30,1,1,1%,1\n2026-11-03,1,1,1%,1\n",
        "Filters.csv": "Filter,Value\nSearch type,Web\n",
      }),
    );
    expect([...unzip(readFileSync(zip)).keys()].sort()).toEqual(["Dates.csv", "Filters.csv", "Pages.csv", "Queries.csv"]);
    const d = readGscExport(zip);
    expect(d.pages).toHaveLength(1);
    expect(d.queries[0].key).toBe("brand");
    expect(d.range).toEqual({ start: "2026-11-03", end: "2026-11-30" });
  });
});

// ---------- CrUX ----------

describe("Chrome UX Report", () => {
  it("adds site-wide field data, a four-week trend, per-page rows, and never double-counts with PageSpeed", async () => {
    const site = await serve(goodSite);
    const periods = ["2026-10-04", "2026-10-11", "2026-10-18", "2026-10-25", "2026-11-01", "2026-11-08"];
    const fake = await fakeApi((url, body) => {
      if (url.startsWith("/crux/records:queryHistoryRecord")) {
        expect(url).toContain("key=crux-test-key-123");
        return {
          json: {
            record: {
              metrics: {
                largest_contentful_paint: { percentilesTimeseries: { p75s: [2100, 2200, 2400, 2600, 2900, 3100] } },
                interaction_to_next_paint: { percentilesTimeseries: { p75s: [120, 130, null, 140, 150, 160] } },
                cumulative_layout_shift: { percentilesTimeseries: { p75s: ["0.05", "0.05", "0.06", "0.05", "0.05", "0.04"] } },
              },
              collectionPeriods: periods.map((p) => ({ firstDate: date(p), lastDate: date(p) })),
            },
          },
        };
      }
      if (url.startsWith("/crux/records:queryRecord")) {
        const u = JSON.parse(body).url as string;
        if (u.includes("zh-")) return { status: 404, json: { error: { code: 404, message: "chrome ux report data not found" } } };
        const slow = u.endsWith("/about/");
        return { json: { record: { metrics: { largest_contentful_paint: { percentiles: { p75: slow ? 4600 : 1900 } }, cumulative_layout_shift: { percentiles: { p75: "0.02" } } } } } };
      }
      if (url.startsWith("/psi")) {
        return { json: { loadingExperience: { metrics: { LARGEST_CONTENTFUL_PAINT_MS: { percentile: 5000, category: "SLOW" } } }, lighthouseResult: { categories: { performance: { score: 0.9 } } } } };
      }
      return { status: 404, json: {} };
    });
    const env = {
      SHIPSEO_CRUX_KEY: "crux-test-key-123",
      SHIPSEO_PROVIDER_BASE_CRUX: fake.origin + "/crux/records",
      SHIPSEO_PAGESPEED: "1",
      SHIPSEO_PROVIDER_BASE_PAGESPEED: fake.origin + "/psi",
    };
    try {
      const r = await audit({ url: site.origin + "/", max: 10, env, cache: new MemoryCache() });
      expect(r.deep!.providers.map((p) => p.provider)).toEqual(["crux", "pagespeed"]);
      const ids = r.findings.map((f) => `${f.id} ${f.url.replace(site.origin, "")}`);
      expect(ids).toContain("cwv.origin-lcp /");
      expect(ids).toContain("cwv.worsening-lcp /");
      expect(ids).not.toContain("cwv.worsening-inp /"); // got worse but still good
      expect(ids).not.toContain("cwv.origin-cls /");
      // CrUX ran first, so the /about/ LCP is CrUX's 4600, and PageSpeed's 5000 for the same page is dropped
      const about = r.findings.filter((f) => f.id === "cwv.lcp" && f.url.endsWith("/about/"));
      expect(about).toHaveLength(1);
      expect(about[0].data?.value).toBe(4600);
      expect(about[0].severity).toBe("high");
      const crux = r.deep!.data.crux as { origin: { periods: string[]; p75: { cls: number[] } }; noData: string[] };
      expect(crux.origin.periods.at(-1)).toBe("2026-11-08");
      expect(crux.origin.p75.cls.at(-1)).toBe(0.04);
      expect(crux.noData.length).toBeGreaterThan(0);
      const md = renderReport(r);
      expect(md).toContain("## Real users: Chrome UX Report");
      expect(md).toMatch(/Largest Contentful Paint \| 3100 ms \| needs improvement \| 2100 ms/);
      // the key is never written into the result
      expect(JSON.stringify(r)).not.toContain("crux-test-key-123");
    } finally {
      await site.close();
      await fake.close();
    }
  });

  it("treats a 404 for the origin as 'not enough traffic', not as an error, and skips page calls", async () => {
    const site = await serve(goodSite);
    const fake = await fakeApi(() => ({ status: 404, json: { error: { code: 404, message: "chrome ux report data not found" } } }));
    try {
      const r = await audit({ url: site.origin + "/", max: 5, env: { SHIPSEO_CRUX_KEY: "k-123456", SHIPSEO_PROVIDER_BASE_CRUX: fake.origin + "/r" } });
      expect(fake.calls).toHaveLength(1);
      expect(r.deep!.providers[0].notes.join(" ")).toMatch(/enough real Chrome visitors/);
      expect(r.findings.filter((f) => f.id.startsWith("cwv."))).toHaveLength(0);
    } finally {
      await site.close();
      await fake.close();
    }
  });
});

// ---------- Search Console ----------

function gscSite(origin: string) {
  const base = goodSite(origin);
  return {
    ...base,
    "/about/": { body: page({ title: "About | Brand", canonical: `${origin}/about/`, robots: "noindex", links: ["/"] }) },
    "/hidden/": { body: page({ title: "A page nobody links to | Brand", canonical: `${origin}/hidden/` }) },
  };
}

describe("Search Console", () => {
  it("joins an export to the crawl: broken pages with traffic, noindex pages that rank, orphans, weak titles", async () => {
    const site = await serve(gscSite);
    const o = site.origin;
    const dir = mkdtempSync(join(tmpdir(), "gsc-"));
    writeFileSync(
      join(dir, "Pages.csv"),
      [
        "Top pages,Clicks,Impressions,CTR,Position",
        `${o}/,120,4000,3%,2.1`, // position 2 expects ~15%, 3% is under half: low CTR
        `${o}/gone/,45,900,5%,4`, // 404 on the site
        `${o}/about/,12,300,4%,6`, // noindex now
        `${o}/hidden/,8,200,4%,7`, // live, not linked, not in sitemap
        `${o}/pricing/,30,400,7.5%,3.2`, // fine
        `https://other.example/x,99,999,9.9%,1`, // other host, ignored
      ].join("\n"),
    );
    writeFileSync(join(dir, "Queries.csv"), "Top queries,Clicks,Impressions,CTR,Position\nbrand,100,1000,10%,1.1\nbrand pricing plans,2,800,0.25%,11.4\nrare,0,10,0%,15\n");
    try {
      const r = await audit({ url: o + "/", max: 20, env: { SHIPSEO_GSC_FILE: dir } });
      const ids = r.findings.filter((f) => f.id.startsWith("gsc.")).map((f) => `${f.id} ${f.url.replace(o, "")} ${f.severity}`);
      expect(ids.sort()).toEqual(["gsc.low-ctr / low", "gsc.traffic-page-broken /gone/ critical", "gsc.traffic-page-noindex /about/ high", "gsc.traffic-page-orphan /hidden/ medium"]);
      // a file import needs no network beyond the site
      expect(r.context.crawl.allowedHosts).toEqual(["127.0.0.1"]);
      const g = r.deep!.data.gsc as { totals: { clicks: number }; strikingDistance: { key: string }[] };
      expect(g.totals.clicks).toBe(120 + 45 + 12 + 8 + 30 + 99);
      expect(g.strikingDistance.map((q) => q.key)).toEqual(["brand pricing plans"]);
      expect(r.deep!.providers[0].notes.join(" ")).toMatch(/other hosts/);
      const md = renderReport(r);
      expect(md).toContain("## Search: Google Search Console");
      expect(md).toContain("| brand pricing plans | 800 | 11.4 | 2 |");
    } finally {
      await site.close();
    }
  });

  it("uses the API with a service account: signs its own JWT, falls back to the URL-prefix property, flags pages losing clicks", async () => {
    const site = await serve(goodSite);
    const o = site.origin;
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    let tokenBody = "";
    const fake = await fakeApi((url, body, headers) => {
      if (url === "/token") {
        tokenBody = body;
        const jwt = new URLSearchParams(body).get("assertion")!;
        const [h, c, s] = jwt.split(".");
        const ok = createVerify("RSA-SHA256").update(`${h}.${c}`).verify(publicKey, Buffer.from(s, "base64url"));
        const claims = JSON.parse(Buffer.from(c, "base64url").toString());
        if (!ok || claims.scope !== "https://www.googleapis.com/auth/webmasters.readonly") return { status: 400, json: { error: "invalid_grant" } };
        return { json: { access_token: "ya29.test-token-abcdef", expires_in: 3600 } };
      }
      expect(headers.authorization).toBe("Bearer ya29.test-token-abcdef");
      if (url.includes("sc-domain")) return { status: 403, json: { error: { message: "User does not have sufficient permission" } } };
      const q = JSON.parse(body) as { startDate: string; dimensions: string[] };
      const isCurrent = Date.parse(q.startDate) > Date.now() - 40 * 86400000;
      if (q.dimensions[0] === "query") return { json: { rows: [{ keys: ["brand"], clicks: 50, impressions: 500, ctr: 0.1, position: 1.5 }] } };
      return {
        json: {
          rows: isCurrent
            ? [
                { keys: [`${o}/`], clicks: 50, impressions: 600, ctr: 0.083, position: 1.4 },
                { keys: [`${o}/pricing/`], clicks: 6, impressions: 300, ctr: 0.02, position: 9.8 },
              ]
            : [
                { keys: [`${o}/`], clicks: 48, impressions: 580, ctr: 0.083, position: 1.5 },
                { keys: [`${o}/pricing/`], clicks: 40, impressions: 500, ctr: 0.08, position: 3.1 },
                { keys: [`${o}/about/`], clicks: 25, impressions: 300, ctr: 0.08, position: 4 },
              ],
        },
      };
    });
    const dir = mkdtempSync(join(tmpdir(), "gsc-"));
    const keyFile = join(dir, "sa.json");
    writeFileSync(keyFile, JSON.stringify({ type: "service_account", client_email: "shipseo@test.iam.gserviceaccount.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }), token_uri: `${fake.origin}/token` }));
    try {
      const r = await audit({ url: o + "/", max: 10, env: { SHIPSEO_GSC_CREDENTIALS: keyFile, SHIPSEO_PROVIDER_BASE_GSC: fake.origin + "/wm" }, cache: new MemoryCache() });
      expect(tokenBody).toContain("grant-type%3Ajwt-bearer");
      const g = r.deep!.data.gsc as { site: string; previousTotals: { clicks: number } };
      expect(g.site).toBe(`${o}/`);
      expect(g.previousTotals.clicks).toBe(113);
      const dropped = r.findings.filter((f) => f.id === "gsc.clicks-dropped").map((f) => f.url.replace(o, "")).sort();
      expect(dropped).toEqual(["/about/", "/pricing/"]);
      const out = JSON.stringify(r);
      expect(out).not.toContain("ya29.test-token");
      expect(out).not.toContain("PRIVATE KEY");
      expect(renderReport(r)).toMatch(/Against the 28 days before: clicks -50%/);
    } finally {
      await site.close();
      await fake.close();
    }
  });

  it("says plainly when no property is readable", async () => {
    const site = await serve(goodSite);
    const fake = await fakeApi(() => ({ status: 403, json: { error: { message: "no access" } } }));
    try {
      const r = await audit({ url: site.origin + "/", max: 3, env: { SHIPSEO_GSC_TOKEN: "tok-123456", SHIPSEO_PROVIDER_BASE_GSC: fake.origin } });
      expect(r.deep!.providers[0].notes.join(" ")).toMatch(/No Search Console property this account can read: tried sc-domain:127\.0\.0\.1 \(403: no access\)/);
    } finally {
      await site.close();
      await fake.close();
    }
  });
});

// ---------- history and trends ----------

function fakeResult(at: string, findings: [string, string, "critical" | "high" | "medium" | "low"][], extra: Partial<CrawlResult> = {}): CrawlResult {
  const fs = findings.map(([id, url, severity]) => ({ id, url, severity, evidence: "", fix: { kind: "metadata" as const, recipe: "", safe: true }, verify: "" }));
  const bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of fs) bySeverity[f.severity]++;
  return {
    shipseo: "0.4.0",
    context: { origin: "https://example.com", startedAt: at } as CrawlResult["context"],
    findings: fs,
    summary: { pages: 100, findings: fs.length, bySeverity, safeFixes: fs.length, durationMs: 1 },
    ...extra,
  };
}

describe("trends between runs", () => {
  it("records each run and reports what changed since the last one", () => {
    const out = mkdtempSync(join(tmpdir(), "hist-"));
    const first = recordRun(
      out,
      fakeResult("2026-11-01T09:00:00Z", [
        ["title.missing", "https://example.com/a", "high"],
        ["title.missing", "https://example.com/b", "high"],
        ["links.broken-internal", "https://example.com/c", "critical"],
      ], { deep: { budgetUsd: 1, providers: [], data: { crux: { origin: { formFactor: "PHONE", periods: ["2026-10-31"], p75: { lcp: [2900], cls: [0.12] } }, pages: {}, noData: [] }, gsc: { source: "file", range: { start: "2026-10-01", end: "2026-10-28" }, totals: { clicks: 100, impressions: 5000, ctr: 0.02, position: 12.3 }, topPages: [], strikingDistance: [], topQueries: [], pagesWithTraffic: 4 } } } }),
    );
    expect(first.previous).toBeNull();
    const second = recordRun(
      out,
      fakeResult("2026-11-08T09:00:00Z", [
        ["title.missing", "https://example.com/a", "high"],
        ["og.missing", "https://example.com/d", "low"],
      ], { deep: { budgetUsd: 1, providers: [], data: { crux: { origin: { formFactor: "PHONE", periods: ["2026-11-07"], p75: { lcp: [2400], cls: [0.08] } }, pages: {}, noData: [] }, gsc: { source: "file", range: { start: "2026-10-08", end: "2026-11-04" }, totals: { clicks: 130, impressions: 5200, ctr: 0.025, position: 11.1 }, topPages: [], strikingDistance: [], topQueries: [], pagesWithTraffic: 5 } } } }),
    );
    expect(second.previous?.at).toBe("2026-11-01T09:00:00Z");
    const t = trendBetween(second.previous!, second.current);
    expect(t.days).toBe(7);
    expect(t.findings).toEqual({ from: 3, to: 2 });
    expect(t.newKeys).toEqual(["og.missing https://example.com/d"]);
    expect(t.goneKeys.sort()).toEqual(["links.broken-internal https://example.com/c", "title.missing https://example.com/b"]);
    expect(t.checks[0]).toEqual({ id: "links.broken-internal", from: 1, to: 0 });
    expect(t.cwv).toEqual([
      { metric: "lcp", from: 2900, to: 2400 },
      { metric: "cls", from: 0.12, to: 0.08 },
    ]);
    expect(t.caveats).toEqual([]);

    const r = fakeResult("2026-11-08T09:00:00Z", []);
    r.context = { ...r.context, pages: [], robots: { found: false, status: 404, raw: "", groups: [], sitemaps: [] }, sitemap: { found: false, urlsTried: [], statuses: {}, source: null, valid: false, urls: [], urlCount: 0, lastmodCount: 0 }, llmsTxt: { found: false, status: 404, startsWithH1: false, linkCount: 0, bytes: 0 }, linkStatus: {}, linkFinal: {}, uaProbe: {}, originVariants: [], crawl: { mode: "discover", max: 500, hitMax: false, queuedNotCrawled: 0, sitemapTotal: 0, sitemapSampled: 0, linkTargets: 0, linkTargetsChecked: 0, allowedHosts: [], refusedRequests: 0, requestsByHost: {} }, profile: "default" } as unknown as CrawlResult["context"];
    const md = renderReport(r, { trend: t });
    expect(md).toContain("## Since last run");
    expect(md).toContain("3 findings then, 2 now (-1). 1 new, 2 gone.");
    expect(md).toContain("| LCP (p75, phones) | 2900 ms | 2400 ms | better |");
    expect(md).toContain("| Search clicks | 100 | 130 | better |");
    expect(md).toContain("| Average position | 12.3 | 11.1 | better |");

    const tl = renderTimeline(readHistory(out));
    expect(tl.split("\n")[0]).toMatch(/Run \(UTC\)\s+Site\s+Pages\s+Findings\s+Critical\s+High\s+LCP\s+INP\s+CLS\s+Clicks/);
    expect(tl).toContain("2026-11-08 09:00");
  });

  it("warns when two runs are not like for like", () => {
    const a = snapshotOf(fakeResult("2026-11-01T00:00:00Z", []));
    const b = { ...snapshotOf(fakeResult("2026-11-02T00:00:00Z", [])), pages: 40, shipseo: "0.5.0" };
    const t = trendBetween(a, b);
    expect(t.caveats.join(" ")).toMatch(/100 pages last time and 40 now/);
    expect(t.caveats.join(" ")).toMatch(/0\.4\.0 to 0\.5\.0/);
  });

  it("keeps only the newest 200 runs and skips a corrupt line", () => {
    const out = mkdtempSync(join(tmpdir(), "hist-"));
    for (let i = 0; i < 205; i++) recordRun(out, fakeResult(new Date(Date.UTC(2026, 0, 1) + i * 86400000).toISOString(), []));
    writeFileSync(join(out, "history.jsonl"), readFileSync(join(out, "history.jsonl"), "utf8") + "{not json\n");
    const h = readHistory(out);
    expect(h).toHaveLength(200);
    expect(h[0].at.startsWith("2026-01-06")).toBe(true);
  });
});
