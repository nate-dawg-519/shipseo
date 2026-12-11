import type { Finding, SiteContext } from "../types.js";

export interface ProviderEstimate {
  /** Number of paid API calls this provider would make for this site */
  requests: number;
  /** Estimated cost in USD, 0 for free providers */
  usd: number;
  /** One line explaining the number, e.g. "10 keywords from your top pages" */
  note: string;
}

export interface ProviderRunArgs {
  ctx: SiteContext;
  env: NodeJS.ProcessEnv;
  /** fetch that enforces the network policy; providers must use this, never global fetch */
  fetch: typeof fetch;
  /** Read-through cache keyed by provider and request, so re-runs do not pay twice */
  cache: ProviderCache;
  log: (msg: string) => void;
  /** Hard cap in USD for this provider's spend in this run */
  budgetUsd: number;
}

export interface ProviderResult {
  findings: Finding[];
  /** Raw per-page or per-query data worth keeping in before.json (small, no secrets) */
  data?: Record<string, unknown>;
  requestsMade: number;
  usdSpent: number;
  /** Things that did not work, in plain words, for the report */
  notes: string[];
}

export interface ProviderCache {
  get<T>(key: string): T | undefined;
  set<T>(key: string, value: T): void;
}

export interface DeepProvider {
  id: string;
  name: string;
  /** Hosts this provider talks to. Added to the network allowlist only when connected. */
  hosts: string[];
  /** Hosts actually needed with this env, when that is fewer than `hosts` (e.g. a local file import needs none). */
  hostsFor?(env: NodeJS.ProcessEnv): string[];
  /** Env vars that must all be present for the provider to count as connected */
  envVars: string[];
  /** Base URL override, for tests and self-hosted proxies: SHIPSEO_PROVIDER_BASE_<ID> */
  defaultBase: string;
  connected(env: NodeJS.ProcessEnv): boolean;
  estimate(ctx: SiteContext, env: NodeJS.ProcessEnv): ProviderEstimate;
  run(args: ProviderRunArgs): Promise<ProviderResult>;
}

/**
 * The provider's API base. SHIPSEO_PROVIDER_BASE_<ID> overrides it (for tests and self-hosted proxies): it is read
 * from the real environment only, never from .env, and must be https, or http on this machine.
 */
export function baseUrl(p: DeepProvider, env: NodeJS.ProcessEnv): string {
  const override = env[`SHIPSEO_PROVIDER_BASE_${p.id.toUpperCase()}`];
  if (!override) return p.defaultBase;
  if (!isSafeBase(override)) throw new Error(`SHIPSEO_PROVIDER_BASE_${p.id.toUpperCase()} must be an https URL, or http on localhost`);
  return override;
}

export function isSafeBase(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol === "https:") return true;
    return u.protocol === "http:" && /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(u.hostname);
  } catch {
    return false;
  }
}

/** The pages worth spending money on: indexable, 200, the home page first, then by section breadth. */
export function keyPages(ctx: SiteContext, n: number): SiteContext["pages"] {
  const html = ctx.pages.filter((p) => p.status === 200 && /html/i.test(p.contentType) && !/noindex/i.test(p.robotsMeta ?? ""));
  const seen = new Set<string>();
  const unique = html.filter((p) => {
    const k = p.url.replace(/\/$/, "");
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const home = unique.find((p) => new URL(p.url).pathname === "/");
  const bySection = new Map<string, typeof unique>();
  for (const p of unique) {
    if (p === home) continue;
    const seg = new URL(p.url).pathname.split("/").filter(Boolean)[0] ?? "";
    const arr = bySection.get(seg) ?? [];
    arr.push(p);
    bySection.set(seg, arr);
  }
  // Round-robin across sections so a 400-article site does not spend its whole budget on articles.
  const out = home ? [home] : [];
  const lists = [...bySection.values()];
  let i = 0;
  while (out.length < n && lists.some((l) => l.length)) {
    const l = lists[i % lists.length];
    const p = l.shift();
    if (p) out.push(p);
    i++;
  }
  return out.slice(0, n);
}

/** A page's primary topic for a search query: the title without the brand suffix. */
export function queryFor(p: SiteContext["pages"][number], brand: string | null): string | null {
  const t = (p.title ?? p.h1s[0] ?? "").trim();
  if (!t) return null;
  let q = t;
  if (brand) q = q.replace(new RegExp(`\\s*[|\\-–:]\\s*${brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i"), "");
  q = q.replace(/\s+/g, " ").trim();
  return q.length >= 4 ? q.slice(0, 80) : null;
}

/** Brand name guess: the common suffix of titles, or the home page title's last segment. */
export function brandOf(ctx: SiteContext): string | null {
  const titles = ctx.pages.map((p) => p.title).filter((t): t is string => Boolean(t));
  const counts = new Map<string, number>();
  for (const t of titles) {
    const m = t.match(/[|\-–:]\s*([^|\-–:]{2,40})\s*$/);
    if (m) counts.set(m[1].trim(), (counts.get(m[1].trim()) ?? 0) + 1);
  }
  const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (best && best[1] >= Math.max(2, titles.length * 0.3)) return best[0];
  const home = ctx.pages.find((p) => new URL(p.url).pathname === "/");
  const ht = home?.title?.split(/[|\-–:]/)[0].trim();
  return ht && ht.length <= 40 ? ht : new URL(ctx.origin).hostname.replace(/^www\./, "").split(".")[0];
}
