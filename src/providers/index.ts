import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { guardedFetch, NetworkPolicy } from "../network.js";
import type { Finding, SiteContext } from "../types.js";
import { crux } from "./crux.js";
import { dataforseo } from "./dataforseo.js";
import { gsc } from "./gsc.js";
import { haimaker } from "./haimaker.js";
import { pagespeed } from "./pagespeed.js";
import type { DeepProvider, ProviderCache, ProviderEstimate } from "./types.js";
import { isSafeBase } from "./types.js";

export { crux, gsc, pagespeed, dataforseo, haimaker };
export type { DeepProvider } from "./types.js";

// Order matters among free providers: CrUX before PageSpeed, so when both report the same page metric
// the direct CrUX number is the one kept.
export const DEEP_PROVIDERS: DeepProvider[] = [crux, gsc, pagespeed, dataforseo, haimaker];

export function connectedDeepProviders(env: NodeJS.ProcessEnv = process.env): DeepProvider[] {
  return DEEP_PROVIDERS.filter((p) => p.connected(env));
}

/** Minimal .env loader (KEY=value, # comments, optional quotes). Never overrides variables already set. */
export function loadDotEnv(dir: string, env: NodeJS.ProcessEnv = process.env): void {
  const file = join(dir, ".env");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || m[1] in env) continue;
    // A .env file can arrive in a pull request. Never let it re-point a provider, which would send your key elsewhere.
    if (m[1].startsWith("SHIPSEO_PROVIDER_BASE_")) continue;
    const raw = m[2];
    const quoted = raw.match(/^(["'])(.*)\1(?:\s+#.*)?$/);
    // Quoted values are taken as written ("p@ss #1" keeps its #); unquoted ones lose a trailing " # comment".
    env[m[1]] = quoted ? quoted[2] : raw.replace(/\s+#.*$/, "");
  }
}

/** File cache in the output directory, 7 day TTL, keyed by sha1 of provider request. Values must be secret-free. */
export class FileCache implements ProviderCache {
  private dir: string;
  constructor(outDir: string, private ttlMs = 7 * 24 * 3600 * 1000) {
    this.dir = join(outDir, ".cache");
  }
  private path(key: string) {
    return join(this.dir, createHash("sha1").update(key).digest("hex") + ".json");
  }
  get<T>(key: string): T | undefined {
    try {
      const p = this.path(key);
      if (!existsSync(p)) return undefined;
      const { at, value } = JSON.parse(readFileSync(p, "utf8")) as { at: number; value: T };
      return Date.now() - at < this.ttlMs ? value : undefined;
    } catch {
      return undefined;
    }
  }
  set<T>(key: string, value: T): void {
    try {
      mkdirSync(this.dir, { recursive: true });
      writeFileSync(this.path(key), JSON.stringify({ at: Date.now(), value }));
    } catch {
      /* cache is best effort */
    }
  }
}

export class MemoryCache implements ProviderCache {
  private m = new Map<string, unknown>();
  get<T>(key: string) {
    return this.m.get(key) as T | undefined;
  }
  set<T>(key: string, value: T) {
    this.m.set(key, value);
  }
}

export interface DeepRunSummary {
  provider: string;
  estimate: ProviderEstimate;
  ran: boolean;
  requestsMade: number;
  usdSpent: number;
  findings: number;
  notes: string[];
}

export interface DeepOptions {
  env?: NodeJS.ProcessEnv;
  /** Total USD the run may spend across all paid providers. Default 1.00. */
  budgetUsd?: number;
  cache?: ProviderCache;
  policy?: NetworkPolicy;
  log?: (msg: string) => void;
  /** Only estimate, do not call anything */
  dryRun?: boolean;
}

/** Run every connected provider against a finished crawl. Free providers run first; paid ones share the budget. */
export async function runDeep(ctx: SiteContext, opts: DeepOptions = {}): Promise<{ findings: Finding[]; summaries: DeepRunSummary[]; data: Record<string, unknown> }> {
  const env = opts.env ?? process.env;
  const log = opts.log ?? (() => {});
  const budget = opts.budgetUsd ?? 1;
  const cache = opts.cache ?? new MemoryCache();
  const policy = opts.policy ?? new NetworkPolicy([ctx.origin]);
  const providers = connectedDeepProviders(env).sort((a, b) => a.estimate(ctx, env).usd - b.estimate(ctx, env).usd);
  const findings: Finding[] = [];
  const summaries: DeepRunSummary[] = [];
  const data: Record<string, unknown> = {};
  let remaining = budget;
  const seen = new Set<string>();

  for (const p of providers) {
    const est = p.estimate(ctx, env);
    const summary: DeepRunSummary = { provider: p.id, estimate: est, ran: false, requestsMade: 0, usdSpent: 0, findings: 0, notes: [] };
    summaries.push(summary);
    if (opts.dryRun) continue;
    if (est.usd > 0 && remaining <= 0) {
      summary.notes.push(`Skipped: budget of $${budget.toFixed(2)} already spent. Raise --budget to include it.`);
      continue;
    }
    for (const h of p.hostsFor ? p.hostsFor(env) : p.hosts) policy.allow(h);
    const override = env[`SHIPSEO_PROVIDER_BASE_${p.id.toUpperCase()}`];
    if (override && isSafeBase(override)) policy.trust(override);
    log(`deep: ${p.name}, ${est.note}${est.usd ? `, about $${est.usd.toFixed(3)}` : ""}`);
    try {
      const r = await p.run({ ctx, env, fetch: guardedFetch(policy), cache, log, budgetUsd: Math.min(remaining, est.usd > 0 ? remaining : Infinity) });
      summary.ran = true;
      summary.requestsMade = r.requestsMade;
      summary.usdSpent = r.usdSpent;
      summary.notes = r.notes;
      remaining -= r.usdSpent;
      // Two providers can measure the same thing (CrUX and PageSpeed both give page CWV): first one wins.
      const fresh = r.findings.filter((f) => !seen.has(`${f.id} ${f.url}`));
      for (const f of fresh) seen.add(`${f.id} ${f.url}`);
      summary.findings = fresh.length;
      findings.push(...fresh);
      if (r.data) data[p.id] = r.data;
    } catch (e) {
      summary.notes.push(`Failed: ${(e as Error).message}`);
    }
  }
  return { findings, summaries, data };
}
