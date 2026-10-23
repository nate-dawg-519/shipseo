import type { CrawlResult, Finding } from "./types.js";

export interface DiffResult {
  fixed: Finding[];
  fixedElsewhere: Finding[];
  stillOpen: Finding[];
  new: Finding[];
  attempted: number;
}

export function findingKey(f: Finding): string {
  return `${f.id} ${f.url.replace(/\/$/, "")}`;
}

/**
 * Compare two crawls. `attempted` is the set of finding keys the agent tried to fix;
 * findings that disappeared without being attempted are reported as fixed elsewhere, not claimed.
 */
export function diff(before: CrawlResult, after: CrawlResult, attempted: string[] = []): DiffResult {
  const attemptedSet = new Set(attempted);
  const afterKeys = new Set(after.findings.map(findingKey));
  const beforeKeys = new Set(before.findings.map(findingKey));

  const fixed: Finding[] = [];
  const fixedElsewhere: Finding[] = [];
  const stillOpen: Finding[] = [];
  for (const f of before.findings) {
    const k = findingKey(f);
    if (afterKeys.has(k)) stillOpen.push(f);
    else if (attemptedSet.size === 0 || attemptedSet.has(k)) fixed.push(f);
    else fixedElsewhere.push(f);
  }
  const added = after.findings.filter((f) => !beforeKeys.has(findingKey(f)));
  return { fixed, fixedElsewhere, stillOpen, new: added, attempted: attemptedSet.size };
}

function short(url: string, origin: string): string {
  return url.startsWith(origin) ? url.slice(origin.length) || "/" : url;
}

export function renderDiff(before: CrawlResult, after: CrawlResult, d: DiffResult): string {
  const origin = before.context.origin;
  const lines: string[] = [];
  lines.push(`## ShipSEO: ${d.fixed.length} fixed, ${d.stillOpen.length} still open, ${d.new.length} new`);
  lines.push("");
  lines.push(`Before: ${before.summary.findings} findings across ${before.summary.pages} pages. After: ${after.summary.findings} findings across ${after.summary.pages} pages.`);
  lines.push("");

  const table = (title: string, fs: Finding[]) => {
    if (!fs.length) return;
    lines.push(`### ${title} (${fs.length})`);
    lines.push("");
    lines.push("| Check | URL | Before |");
    lines.push("|---|---|---|");
    for (const f of fs.slice(0, 50)) lines.push(`| \`${f.id}\` | \`${short(f.url, origin)}\` | ${f.evidence.replace(/\|/g, "\\|")} |`);
    if (fs.length > 50) lines.push(`| | and ${fs.length - 50} more | |`);
    lines.push("");
  };

  table("Fixed in this change", d.fixed);
  table("Fixed, but not by this change", d.fixedElsewhere);
  table("Still open", d.stillOpen);
  table("New since the baseline", d.new);

  if (d.new.length) {
    lines.push("> New findings after a fix usually mean the fix introduced a regression. Check these before merging.");
    lines.push("");
  }
  return lines.join("\n");
}
