import type { CrawlResult, Finding, Severity } from "./types.js";

const SEV: Severity[] = ["critical", "high", "medium", "low"];

export function summarise(findings: Finding[], pages: number, durationMs: number): CrawlResult["summary"] {
  const bySeverity: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  let safeFixes = 0;
  for (const f of findings) {
    bySeverity[f.severity]++;
    if (f.fix.safe) safeFixes++;
  }
  return { pages, findings: findings.length, bySeverity, safeFixes, durationMs };
}

function shortUrl(url: string, origin: string): string {
  return url.startsWith(origin) ? url.slice(origin.length) || "/" : url;
}

export function renderReport(result: CrawlResult): string {
  const { context, findings, summary } = result;
  const lines: string[] = [];
  lines.push(`# ShipSEO report: ${context.origin}`);
  lines.push("");
  lines.push(`Crawled ${summary.pages} pages in ${(summary.durationMs / 1000).toFixed(1)}s on ${context.startedAt.slice(0, 16).replace("T", " ")} UTC.`);
  lines.push("");
  lines.push("| Severity | Findings |");
  lines.push("|---|---:|");
  for (const s of SEV) lines.push(`| ${s} | ${summary.bySeverity[s]} |`);
  lines.push(`| **total** | **${summary.findings}** |`);
  lines.push("");
  lines.push(`${summary.safeFixes} findings have a safe fix (cannot make rankings worse). The rest need a decision.`);
  lines.push("");

  lines.push("## Site");
  lines.push("");
  lines.push(`- robots.txt: ${context.robots.found ? `found, ${context.robots.groups.length} groups, ${context.robots.sitemaps.length} sitemap lines` : "not found"}`);
  lines.push(`- sitemap: ${context.sitemap.found ? `${context.sitemap.urls.length} URLs from ${context.sitemap.source}${context.sitemap.valid ? "" : " (invalid)"}` : "not found"}`);
  lines.push(`- llms.txt: ${context.llmsTxt.found ? "found" : "not found"}`);
  lines.push("");

  const byId = new Map<string, Finding[]>();
  for (const f of findings) {
    const arr = byId.get(f.id) ?? [];
    arr.push(f);
    byId.set(f.id, arr);
  }

  lines.push("## Findings by check");
  lines.push("");
  lines.push("| Check | Severity | Count | Safe fix |");
  lines.push("|---|---|---:|---|");
  for (const [id, fs] of byId) lines.push(`| \`${id}\` | ${fs[0].severity} | ${fs.length} | ${fs[0].fix.safe ? "yes" : "no"} |`);
  lines.push("");

  lines.push("## Details");
  lines.push("");
  for (const [id, fs] of byId) {
    lines.push(`### \`${id}\` (${fs[0].severity}, ${fs.length})`);
    lines.push("");
    lines.push(`**Fix:** ${fs[0].fix.recipe}`);
    lines.push("");
    lines.push(`**Verify:** ${fs[0].verify}`);
    lines.push("");
    const shown = fs.slice(0, 25);
    for (const f of shown) lines.push(`- \`${shortUrl(f.url, context.origin)}\`: ${f.evidence}`);
    if (fs.length > shown.length) lines.push(`- and ${fs.length - shown.length} more`);
    lines.push("");
  }

  if (!findings.length) {
    lines.push("No findings. Nothing to ship.");
    lines.push("");
  }

  return lines.join("\n");
}
