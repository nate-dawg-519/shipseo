import type { Finding, Fix, PageData, Severity, SiteContext } from "../types.js";

export function finding(
  id: string,
  severity: Severity,
  url: string,
  evidence: string,
  fix: Fix,
  verify: string,
  data?: Record<string, unknown>,
): Finding {
  return { id, severity, url, evidence, fix, verify, ...(data ? { data } : {}) };
}

/** Pages that returned HTML with a 200 and were not just redirect records. */
export function htmlPages(ctx: SiteContext): PageData[] {
  const seen = new Set<string>();
  return ctx.pages.filter((p) => {
    if (p.status !== 200 || !/html/i.test(p.contentType)) return false;
    const key = p.url.replace(/\/$/, "");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function isHome(url: string, origin: string): boolean {
  try {
    const u = new URL(url);
    return u.origin.replace("://www.", "://") === origin.replace("://www.", "://") && (u.pathname === "/" || u.pathname === "") && !u.search;
  } catch {
    return false;
  }
}

export function hasNoindex(p: PageData): boolean {
  const m = (p.robotsMeta ?? "").toLowerCase();
  const x = (p.xRobotsTag ?? "").toLowerCase();
  return /\bnoindex\b/.test(m) || /\bnoindex\b/.test(x) || /\bnone\b/.test(m);
}

export function trimUrl(u: string): string {
  return u.replace(/\/$/, "");
}

export function groupBy<T>(items: T[], key: (t: T) => string | null): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const it of items) {
    const k = key(it);
    if (k === null) continue;
    const arr = m.get(k) ?? [];
    arr.push(it);
    m.set(k, arr);
  }
  return m;
}
