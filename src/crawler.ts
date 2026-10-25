import { parseRobots } from "./robots.js";
import { looksLikeAsset, normaliseUrl, parsePage, sameSite } from "./page.js";
import type { CrawlOptions, PageData, RobotsTxt, SiteContext, SitemapInfo } from "./types.js";

const DEFAULT_UA = "Mozilla/5.0 (compatible; ShipSEO/0.1; +https://github.com/shipseo/shipseo)";

interface FetchResult {
  finalUrl: string;
  status: number;
  chain: string[];
  headers: Headers | null;
  body: string;
  ms: number;
  error?: string;
}

const MAX_BODY_BYTES = 5 * 1024 * 1024;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Read at most MAX_BODY_BYTES of a response as text. Pages larger than that are truncated, which is itself a finding-worthy fact. */
async function readCapped(res: Response): Promise<{ text: string; truncated: boolean }> {
  if (!res.body) return { text: await res.text(), truncated: false };
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let truncated = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      chunks.push(value.subarray(0, value.byteLength - (total - MAX_BODY_BYTES)));
      truncated = true;
      await reader.cancel().catch(() => {});
      break;
    }
    chunks.push(value);
  }
  return { text: new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks)), truncated };
}

function retryAfterMs(res: Response): number {
  const h = res.headers.get("retry-after");
  if (!h) return 2000;
  const secs = Number(h);
  if (!Number.isNaN(secs)) return Math.min(secs * 1000, 30000);
  const at = Date.parse(h);
  return Number.isNaN(at) ? 2000 : Math.min(Math.max(at - Date.now(), 0), 30000);
}

async function fetchFollowing(url: string, ua: string, timeoutMs: number, wantBody = true): Promise<FetchResult> {
  const chain: string[] = [];
  let current = url;
  const started = Date.now();
  let retried = false;
  for (let hop = 0; hop < 10; hop++) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const res = await fetch(current, {
        redirect: "manual",
        signal: ac.signal,
        headers: { "user-agent": ua, accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" },
      });
      clearTimeout(timer);
      // One retry on rate limiting or a transient server error, honouring Retry-After.
      if ((res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) && !retried) {
        retried = true;
        const wait = retryAfterMs(res);
        await res.body?.cancel().catch(() => {});
        await sleep(wait);
        hop--;
        continue;
      }
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        const next = normaliseUrl(res.headers.get("location")!, current);
        if (!next) return { finalUrl: current, status: res.status, chain, headers: res.headers, body: "", ms: Date.now() - started };
        chain.push(current);
        current = next;
        await res.body?.cancel().catch(() => {});
        continue;
      }
      if (!wantBody) {
        await res.body?.cancel().catch(() => {});
        return { finalUrl: current, status: res.status, chain, headers: res.headers, body: "", ms: Date.now() - started };
      }
      const { text, truncated } = await readCapped(res);
      return {
        finalUrl: current,
        status: res.status,
        chain,
        headers: res.headers,
        body: text,
        ms: Date.now() - started,
        ...(truncated ? { error: `body truncated at ${MAX_BODY_BYTES} bytes` } : {}),
      };
    } catch (e) {
      clearTimeout(timer);
      const err = e as Error & { cause?: { code?: string } };
      if (!retried && err.name !== "AbortError") {
        // Connection reset, DNS blip, TLS hiccup: one retry after a short pause.
        retried = true;
        await sleep(1000);
        hop--;
        continue;
      }
      const msg = err.name === "AbortError" ? `timeout after ${timeoutMs}ms` : err.cause?.code ?? err.message;
      return { finalUrl: current, status: 0, chain, headers: null, body: "", ms: Date.now() - started, error: msg };
    }
  }
  return { finalUrl: current, status: 0, chain, headers: null, body: "", ms: Date.now() - started, error: "too many redirects" };
}

function swapOrigin(url: string, from: string, to: string): string {
  if (from === to) return url;
  try {
    const u = new URL(url);
    const f = new URL(from);
    if (u.host.replace(/^www\./, "") !== f.host.replace(/^www\./, "")) return url;
    const t = new URL(to);
    u.protocol = t.protocol;
    u.host = t.host;
    return u.toString();
  } catch {
    return url;
  }
}

function extractLocs(xml: string): string[] {
  const out: string[] = [];
  const re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) out.push(m[1].replace(/&amp;/g, "&"));
  return out;
}

async function loadSitemap(
  robots: RobotsTxt,
  origin: string,
  fetchOrigin: string,
  ua: string,
  timeoutMs: number,
  log: (m: string) => void,
): Promise<SitemapInfo> {
  const candidates = [...robots.sitemaps, new URL("/sitemap.xml", origin).toString(), new URL("/sitemap_index.xml", origin).toString()];
  const tried: string[] = [];
  const seen = new Set<string>();
  for (const cand of candidates) {
    if (seen.has(cand)) continue;
    seen.add(cand);
    tried.push(cand);
    const res = await fetchFollowing(swapOrigin(cand, origin, fetchOrigin), ua, timeoutMs);
    if (res.status !== 200) continue;
    const body = res.body.trim();
    if (!body.startsWith("<")) return { found: true, urlsTried: tried, source: cand, valid: false, error: "Not XML", urls: [] };
    if (!/<(urlset|sitemapindex)[\s>]/i.test(body)) {
      return { found: true, urlsTried: tried, source: cand, valid: false, error: "No <urlset> or <sitemapindex> root", urls: [] };
    }
    const urls = new Set<string>();
    if (/<sitemapindex/i.test(body)) {
      const children = extractLocs(body).slice(0, 20);
      log(`sitemap index with ${children.length} child sitemaps`);
      for (const child of children) {
        const c = await fetchFollowing(swapOrigin(child, origin, fetchOrigin), ua, timeoutMs);
        if (c.status === 200) for (const u of extractLocs(c.body)) urls.add(swapOrigin(u, fetchOrigin, origin));
      }
    } else {
      for (const u of extractLocs(body)) urls.add(swapOrigin(u, fetchOrigin, origin));
    }
    return { found: true, urlsTried: tried, source: cand, valid: true, urls: [...urls] };
  }
  return { found: false, urlsTried: tried, source: null, valid: false, urls: [] };
}

function sampleEvenly<T>(arr: T[], n: number): T[] {
  if (arr.length <= n) return arr;
  const out: T[] = [];
  const step = arr.length / n;
  for (let i = 0; i < n; i++) out.push(arr[Math.floor(i * step)]);
  return out;
}

async function pool<T>(items: T[], concurrency: number, fn: (item: T) => Promise<void>, delayMs = 0): Promise<void> {
  let i = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (i < items.length) {
      const item = items[i++];
      await fn(item);
      if (delayMs) await sleep(delayMs);
    }
  });
  await Promise.all(workers);
}

export async function crawl(opts: CrawlOptions): Promise<SiteContext> {
  const log = opts.log ?? (() => {});
  const ua = opts.userAgent ?? DEFAULT_UA;
  const timeoutMs = opts.timeoutMs ?? 15000;
  const max = opts.max ?? 500;
  const concurrency = opts.delayMs ? 1 : (opts.concurrency ?? 8);
  const delayMs = opts.delayMs ?? 0;

  const start = new URL(opts.url);
  const origin = start.origin;
  const fetchOrigin = opts.base ? new URL(opts.base).origin : origin;
  const toFetch = (u: string) => swapOrigin(u, origin, fetchOrigin);
  const toIdentity = (u: string) => swapOrigin(u, fetchOrigin, origin);

  log(`crawling ${origin}${fetchOrigin !== origin ? ` via ${fetchOrigin}` : ""}`);

  const robotsRes = await fetchFollowing(toFetch(new URL("/robots.txt", origin).toString()), ua, timeoutMs);
  const robots = parseRobots(robotsRes.status === 200 ? robotsRes.body : "", robotsRes.status);
  const llmsRes = await fetchFollowing(toFetch(new URL("/llms.txt", origin).toString()), ua, timeoutMs, false);
  const llmsTxt = { found: llmsRes.status === 200, status: llmsRes.status };

  const sitemap = await loadSitemap(robots, origin, fetchOrigin, ua, timeoutMs, log);
  log(sitemap.found ? `sitemap: ${sitemap.urls.length} urls from ${sitemap.source}` : "sitemap: not found");

  const sitemapSet = new Set(sitemap.urls.map((u) => u.replace(/\/$/, "")));
  const inSitemap = (u: string) => sitemapSet.has(u.replace(/\/$/, ""));

  const discoveryMode = !opts.urls;
  const queue: string[] = [];
  const queued = new Set<string>();
  const enqueue = (u: string) => {
    const key = u.replace(/\/$/, "");
    if (queued.has(key)) return false;
    queued.add(key);
    queue.push(u);
    return true;
  };

  if (opts.urls) {
    for (const u of opts.urls) enqueue(toIdentity(u));
  } else {
    enqueue(start.toString());
    for (const u of sampleEvenly(sitemap.urls, max)) if (sameSite(u, origin)) enqueue(u);
  }

  const pages: PageData[] = [];
  const linkStatus: Record<string, number> = {};
  const seenPages = new Set<string>();

  const fetchPage = async (url: string) => {
    const res = await fetchFollowing(toFetch(url), ua, timeoutMs);
    const finalUrl = toIdentity(res.finalUrl);
    const contentType = res.headers?.get("content-type") ?? "";
    const base: PageData = {
      url: finalUrl,
      requestedUrl: url,
      status: res.status,
      redirectChain: res.chain.map(toIdentity),
      contentType,
      fetchMs: res.ms,
      title: null,
      description: null,
      h1s: [],
      canonical: null,
      canonicalRaw: null,
      robotsMeta: null,
      xRobotsTag: res.headers?.get("x-robots-tag") ?? null,
      lang: null,
      viewport: null,
      og: { title: null, description: null, image: null },
      jsonLd: [],
      internalLinks: [],
      externalLinkCount: 0,
      imagesTotal: 0,
      imagesMissingAlt: [],
      wordCount: 0,
      htmlBytes: res.body.length,
      inSitemap: inSitemap(url) || inSitemap(finalUrl),
      error: res.error,
    };
    linkStatus[url] = res.status;
    linkStatus[finalUrl] = res.status;
    if (res.status === 200 && /html/i.test(contentType)) {
      const parsed = parsePage(res.body, finalUrl);
      parsed.internalLinks = parsed.internalLinks.map(toIdentity);
      if (parsed.canonical) parsed.canonical = toIdentity(normaliseUrl(parsed.canonical, finalUrl) ?? parsed.canonical);
      Object.assign(base, parsed);
    }
    return base;
  };

  // Breadth-first: process the queue in waves so discovery can add to it.
  while (queue.length && pages.length < max) {
    const wave = queue.splice(0, Math.min(queue.length, max - pages.length));
    await pool(wave, concurrency, async (url) => {
      const page = await fetchPage(url);
      const key = page.url.replace(/\/$/, "");
      if (seenPages.has(key) && page.redirectChain.length) {
        // A redirect landed on a page we already have. Keep the redirect record for the chain check.
        pages.push({ ...page, internalLinks: [] });
        return;
      }
      seenPages.add(key);
      pages.push(page);
      log(`${page.status} ${page.url} (${page.fetchMs}ms)`);
      if (discoveryMode) {
        for (const l of page.internalLinks) {
          if (!looksLikeAsset(l) && pages.length + queue.length < max) enqueue(l);
        }
      }
    }, delayMs);
  }

  // Check every internal link target we have not already fetched (status only).
  const targets = new Set<string>();
  for (const p of pages) for (const l of p.internalLinks) if (!(l in linkStatus)) targets.add(l);
  const targetList = [...targets].slice(0, 1000);
  if (targetList.length) log(`checking ${targetList.length} linked urls`);
  await pool(
    targetList,
    concurrency,
    async (url) => {
      const res = await fetchFollowing(toFetch(url), ua, timeoutMs, false);
      linkStatus[url] = res.status;
    },
    delayMs,
  );

  return {
    origin,
    fetchOrigin,
    startedAt: new Date().toISOString(),
    robots,
    sitemap,
    llmsTxt,
    pages,
    linkStatus,
  };
}
