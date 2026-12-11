import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { findingKey } from "./diff.js";
import type { CrawlResult, Severity } from "./types.js";
import type { CruxData, MetricName } from "./providers/crux.js";
import { fmt } from "./providers/crux.js";
import type { GscData } from "./providers/gsc.js";

/**
 * Trends between runs. Every `shipseo check` appends one compact line to <out>/history.jsonl:
 * counts, finding keys, and the headline real-world numbers when CrUX or Search Console are connected.
 * Commit the file (Watch mode can) and the report gains a "Since last run" section and `shipseo trend`
 * prints the timeline. Nothing here leaves the machine.
 */

export const HISTORY_FILE = "history.jsonl";
/** Oldest lines are dropped past this, so the file stays small enough to commit. */
const KEEP = 200;

export interface Snapshot {
  at: string;
  shipseo: string;
  origin: string;
  pages: number;
  partial: boolean;
  findings: number;
  bySeverity: Record<Severity, number>;
  byCheck: Record<string, number>;
  /** "id url" for every finding, so the next run can say exactly what is new and what went */
  keys: string[];
  /** Site-wide p75 on phones, latest CrUX window */
  cwv?: Partial<Record<MetricName, number>> & { window?: string };
  gsc?: { clicks: number; impressions: number; ctr: number; position: number; range: { start: string; end: string } | null; source: string };
}

export function snapshotOf(r: CrawlResult): Snapshot {
  const byCheck: Record<string, number> = {};
  for (const f of r.findings) byCheck[f.id] = (byCheck[f.id] ?? 0) + 1;
  const s: Snapshot = {
    at: r.context.startedAt,
    shipseo: r.shipseo,
    origin: r.context.origin,
    pages: r.summary.pages,
    partial: Boolean(r.summary.partial),
    findings: r.summary.findings,
    bySeverity: { ...r.summary.bySeverity },
    byCheck,
    keys: r.findings.map(findingKey).sort(),
  };
  const crux = r.deep?.data.crux as CruxData | undefined;
  if (crux?.origin) {
    const cwv: Snapshot["cwv"] = { window: crux.origin.periods.at(-1) };
    for (const [m, series] of Object.entries(crux.origin.p75) as [MetricName, (number | null)[]][]) {
      const v = [...series].reverse().find((x) => x !== null);
      if (v !== undefined && v !== null) cwv[m] = v;
    }
    s.cwv = cwv;
  }
  const gsc = r.deep?.data.gsc as GscData | undefined;
  if (gsc) s.gsc = { ...gsc.totals, range: gsc.range, source: gsc.source };
  return s;
}

export function readHistory(outDir: string): Snapshot[] {
  const p = join(outDir, HISTORY_FILE);
  if (!existsSync(p)) return [];
  const out: Snapshot[] = [];
  for (const line of readFileSync(p, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line) as Snapshot);
    } catch {
      /* a hand-edited or truncated line is skipped, not fatal */
    }
  }
  return out;
}

/** Append a run and return the previous run for the same origin, if any. */
export function recordRun(outDir: string, r: CrawlResult): { previous: Snapshot | null; current: Snapshot } {
  const all = readHistory(outDir);
  const current = snapshotOf(r);
  const previous = [...all].reverse().find((s) => s.origin === current.origin) ?? null;
  const kept = [...all, current].slice(-KEEP);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, HISTORY_FILE), kept.map((s) => JSON.stringify(s)).join("\n") + "\n");
  return { previous, current };
}

export interface Trend {
  since: string;
  days: number;
  findings: { from: number; to: number };
  bySeverity: Record<Severity, { from: number; to: number }>;
  newKeys: string[];
  goneKeys: string[];
  /** Checks whose count changed, biggest movement first */
  checks: { id: string; from: number; to: number }[];
  cwv: { metric: MetricName; from: number; to: number }[];
  gsc?: { from: NonNullable<Snapshot["gsc"]>; to: NonNullable<Snapshot["gsc"]> };
  /** Set when the two runs are not like for like, in plain words */
  caveats: string[];
}

export function trendBetween(prev: Snapshot, cur: Snapshot): Trend {
  const sev: Severity[] = ["critical", "high", "medium", "low"];
  const prevKeys = new Set(prev.keys);
  const curKeys = new Set(cur.keys);
  const ids = new Set([...Object.keys(prev.byCheck), ...Object.keys(cur.byCheck)]);
  const checks = [...ids]
    .map((id) => ({ id, from: prev.byCheck[id] ?? 0, to: cur.byCheck[id] ?? 0 }))
    .filter((c) => c.from !== c.to)
    .sort((a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from) || a.id.localeCompare(b.id));
  const cwv: Trend["cwv"] = [];
  for (const m of ["lcp", "inp", "cls", "fcp", "ttfb"] as const) {
    const a = prev.cwv?.[m];
    const b = cur.cwv?.[m];
    if (a !== undefined && b !== undefined) cwv.push({ metric: m, from: a, to: b });
  }
  const caveats: string[] = [];
  if (prev.pages && Math.abs(cur.pages - prev.pages) / prev.pages > 0.2) caveats.push(`the crawl covered ${prev.pages} pages last time and ${cur.pages} now, so counts are not like for like`);
  if (prev.partial !== cur.partial) caveats.push(cur.partial ? "this crawl was partial and the last one was not" : "the last crawl was partial and this one was not");
  if (prev.shipseo !== cur.shipseo) caveats.push(`ShipSEO changed from ${prev.shipseo} to ${cur.shipseo}, which can add or retune checks`);
  if (prev.cwv?.window && prev.cwv.window === cur.cwv?.window) caveats.push("CrUX has not published a new window since the last run");
  return {
    since: prev.at,
    days: Math.max(0, Math.round((Date.parse(cur.at) - Date.parse(prev.at)) / 86400000)),
    findings: { from: prev.findings, to: cur.findings },
    bySeverity: Object.fromEntries(sev.map((s) => [s, { from: prev.bySeverity[s] ?? 0, to: cur.bySeverity[s] ?? 0 }])) as Trend["bySeverity"],
    newKeys: cur.keys.filter((k) => !prevKeys.has(k)),
    goneKeys: prev.keys.filter((k) => !curKeys.has(k)),
    checks,
    cwv,
    ...(prev.gsc && cur.gsc ? { gsc: { from: prev.gsc, to: cur.gsc } } : {}),
    caveats,
  };
}

const arrow = (from: number, to: number, lowerIsBetter = true) => (to === from ? "no change" : (to < from) === lowerIsBetter ? "better" : "worse");
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

/** The "Since last run" section for report.md. */
export function renderTrend(t: Trend): string {
  const L: string[] = [];
  L.push("## Since last run");
  L.push("");
  L.push(
    `Compared with ${t.since.slice(0, 16).replace("T", " ")} UTC (${t.days === 0 ? "earlier today" : `${t.days} day${t.days === 1 ? "" : "s"} ago`}): ${t.findings.from} findings then, ${t.findings.to} now (${signed(t.findings.to - t.findings.from)}). ${t.newKeys.length} new, ${t.goneKeys.length} gone.`,
  );
  if (t.caveats.length) L.push(`\n> Not like for like: ${t.caveats.join("; ")}.`);
  L.push("");
  L.push("| Severity | Then | Now | Change |");
  L.push("|---|---:|---:|---:|");
  for (const [s, v] of Object.entries(t.bySeverity)) L.push(`| ${s} | ${v.from} | ${v.to} | ${signed(v.to - v.from)} |`);
  L.push("");
  if (t.checks.length) {
    L.push("| Check | Then | Now |");
    L.push("|---|---:|---:|");
    for (const c of t.checks.slice(0, 12)) L.push(`| \`${c.id}\` | ${c.from} | ${c.to} |`);
    if (t.checks.length > 12) L.push(`| and ${t.checks.length - 12} more checks changed | | |`);
    L.push("");
  }
  if (t.cwv.length || t.gsc) {
    L.push("| Real-world metric | Then | Now | |");
    L.push("|---|---:|---:|---|");
    for (const c of t.cwv) L.push(`| ${c.metric.toUpperCase()} (p75, phones) | ${fmt(c.metric, c.from)} | ${fmt(c.metric, c.to)} | ${arrow(c.from, c.to)} |`);
    if (t.gsc) {
      const { from: a, to: b } = t.gsc;
      L.push(`| Search clicks | ${a.clicks} | ${b.clicks} | ${arrow(a.clicks, b.clicks, false)} |`);
      L.push(`| Search impressions | ${a.impressions} | ${b.impressions} | ${arrow(a.impressions, b.impressions, false)} |`);
      L.push(`| Click-through | ${pct(a.ctr)} | ${pct(b.ctr)} | ${arrow(a.ctr, b.ctr, false)} |`);
      L.push(`| Average position | ${a.position.toFixed(1)} | ${b.position.toFixed(1)} | ${arrow(a.position, b.position)} |`);
      if (a.range && b.range && (a.range.end !== b.range.end || a.source !== b.source)) {
        L.push("");
        L.push(`> Search Console windows: ${a.range.start} to ${a.range.end} then, ${b.range.start} to ${b.range.end} now. Compare like with like: both are totals for their window.`);
      }
    }
    L.push("");
  }
  return L.join("\n");
}

/** `shipseo trend`: one line per run, newest last. */
export function renderTimeline(runs: Snapshot[], origin?: string): string {
  const rs = origin ? runs.filter((r) => r.origin === origin) : runs;
  if (!rs.length) return "No runs recorded yet. Every shipseo check adds one to shipseo/history.jsonl.\n";
  const hasCwv = rs.some((r) => r.cwv);
  const hasGsc = rs.some((r) => r.gsc);
  const head = ["Run (UTC)", "Site", "Pages", "Findings", "Critical", "High"];
  if (hasCwv) head.push("LCP", "INP", "CLS");
  if (hasGsc) head.push("Clicks", "Impr.", "Pos.");
  const rows = rs.map((r) => {
    const row = [r.at.slice(0, 16).replace("T", " "), r.origin.replace(/^https?:\/\//, ""), String(r.pages) + (r.partial ? "*" : ""), String(r.findings), String(r.bySeverity.critical), String(r.bySeverity.high)];
    if (hasCwv) row.push(fmt("lcp", r.cwv?.lcp), fmt("inp", r.cwv?.inp), fmt("cls", r.cwv?.cls));
    if (hasGsc) row.push(r.gsc ? String(r.gsc.clicks) : "-", r.gsc ? String(r.gsc.impressions) : "-", r.gsc ? r.gsc.position.toFixed(1) : "-");
    return row;
  });
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (cells: string[]) => cells.map((c, i) => (i < 2 ? c.padEnd(w[i]) : c.padStart(w[i]))).join("  ");
  const out = [line(head), ...rows.map(line)];
  if (rs.some((r) => r.partial)) out.push("", "* partial crawl");
  return out.join("\n") + "\n";
}
