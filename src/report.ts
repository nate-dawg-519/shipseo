import { allChecks } from "./checks/index.js";
import { indexablePages } from "./checks/helpers.js";
import type { BrokenLink } from "./checks/links.js";
import type { CrawlResult, Finding, PageData, Severity, SiteContext } from "./types.js";

const SEV: Severity[] = ["critical", "high", "medium", "low"];
const SEV_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

/** Human labels for the "passed" list. Checks without one fall back to the id. */
const LABELS: Record<string, string> = {
  "http.not-200": "Every sitemap and linked URL returns 200",
  "http.redirect-chain": "No redirect chains",
  "http.mixed-host": "Internal links use one scheme and host",
  "http.origin-redirect": "http, www and non-www all reach the site in one hop",
  "title.missing": "Every indexable page has a title",
  "title.duplicate": "Titles are unique",
  "title.length": "Titles are 10 to 70 characters",
  "title.generic": "No generic titles",
  "meta.description.missing": "Every indexable page has a meta description",
  "meta.description.duplicate": "Descriptions are unique",
  "meta.description.length": "Descriptions are 50 to 160 characters",
  "h1.missing": "Every page has an h1",
  "h1.multiple": "One h1 per page",
  "canonical.missing": "Every page has a canonical",
  "canonical.relative": "Canonicals are absolute",
  "canonical.mismatch": "No canonical loops or conflicts",
  "robots.noindex-in-sitemap": "No noindex pages in the sitemap",
  "robots.blocked-in-sitemap": "No robots-blocked pages in the sitemap",
  "robots.no-sitemap-directive": "robots.txt declares the sitemap",
  "robots.sitemap-404": "Declared sitemaps exist",
  "sitemap.missing": "Sitemap present",
  "sitemap.invalid": "Sitemap is valid XML",
  "sitemap.no-lastmod": "Sitemap carries lastmod",
  "sitemap.orphan": "Every indexable page is in the sitemap",
  "links.broken-internal": "No broken internal links",
  "links.redirected-internal": "No internal links through redirects",
  "schema.invalid-json": "All JSON-LD parses",
  "schema.missing-context": "All JSON-LD has @context",
  "schema.home-missing-org": "Home page has Organization or WebSite schema",
  "og.missing": "Open Graph tags present",
  "og.image-unreachable": "og:image URLs resolve",
  "html.lang-missing": "html lang set",
  "html.viewport-missing": "Viewport meta present",
  "html.thin-server-html": "Indexable pages have substantive server HTML",
  "images.alt-missing": "Images have alt text",
  "images.dimensions-missing": "Images declare width and height",
  "hreflang.invalid-code": "hreflang codes are valid",
  "hreflang.no-self": "hreflang sets include the page itself",
  "hreflang.not-reciprocal": "hreflang links are reciprocal",
  "hreflang.target-not-200": "hreflang alternates resolve",
  "ai.bots-blocked": "AI search agents allowed in robots.txt",
  "ai.bots-blocked-at-edge": "AI crawlers not blocked at the edge",
  "ai.training-bots-blocked": "AI training crawlers allowed in robots.txt",
  "ai.pages-blocked-for-ai": "AI search agents may fetch every page Google may",
  "ai.snippet-blocked": "No nosnippet keeping pages out of AI Overviews",
  "ai.content-unstructured": "Long pages are split into sections",
  "schema.org-no-sameas": "Home Organization lists its other profiles (sameAs)",
  "schema.article-incomplete": "Articles carry headline, dates and author",
  "ai.llms-txt-missing": "llms.txt present",
  "ai.llms-txt-thin": "llms.txt has an H1 and links",
};

export function summarise(findings: Finding[], ctx: SiteContext, durationMs: number): CrawlResult["summary"] {
  const bySeverity: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  let safeFixes = 0;
  for (const f of findings) {
    bySeverity[f.severity]++;
    if (f.fix.safe) safeFixes++;
  }
  const partial: string[] = [];
  if (ctx.crawl.hitMax) partial.push(`crawl stopped at --max ${ctx.crawl.max} with ${ctx.crawl.queuedNotCrawled} queued URLs left`);
  if (ctx.crawl.sitemapTotal > ctx.crawl.sitemapSampled && ctx.crawl.mode === "discover") partial.push(`sampled ${ctx.crawl.sitemapSampled} of ${ctx.crawl.sitemapTotal} sitemap URLs`);
  if (ctx.crawl.linkCheckAborted) partial.push(ctx.crawl.linkCheckAborted);
  return {
    pages: ctx.pages.length,
    findings: findings.length,
    bySeverity,
    safeFixes,
    durationMs,
    ...(partial.length ? { partial: partial.join("; ") } : {}),
  };
}

function shortUrl(url: string, origin: string): string {
  return url.startsWith(origin) ? url.slice(origin.length) || "/" : url;
}

function section(url: string): string {
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    return parts.length > 1 ? `/${parts[0]}/` : parts.length === 1 ? "/(top level)" : "/";
  } catch {
    return "/";
  }
}

export interface Scope {
  /** "site", "template" or "pages" */
  kind: "site" | "template" | "pages";
  label: string;
}

/**
 * Decide whether a group of findings is a per-page problem or a template problem.
 * Template: one path section holds 80%+ of the findings, and the findings cover 80%+ of that section's pages.
 */
export function scopeOf(fs: Finding[], pages: PageData[]): Scope {
  const html = pages.filter((p) => p.status === 200 && /html/i.test(p.contentType));
  const urls = new Set(fs.map((f) => f.url.replace(/\/$/, "")));
  const bySection = new Map<string, number>();
  for (const u of urls) bySection.set(section(u), (bySection.get(section(u)) ?? 0) + 1);
  const [top, count] = [...bySection.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["/", 0];
  const sectionPages = html.filter((p) => section(p.url) === top).length;
  if (count >= 5 && count >= urls.size * 0.8 && sectionPages > 0 && count >= sectionPages * 0.8 && sectionPages < html.length) {
    return { kind: "template", label: `template: ${top} (${count} of ${sectionPages} pages)` };
  }
  if (html.length >= 5 && urls.size >= html.length * 0.8) return { kind: "site", label: `site-wide (${urls.size} of ${html.length} pages)` };
  return { kind: "pages", label: `${urls.size} page${urls.size === 1 ? "" : "s"}` };
}

function groupById(findings: Finding[]): Map<string, Finding[]> {
  const byId = new Map<string, Finding[]>();
  for (const f of findings) {
    const arr = byId.get(f.id) ?? [];
    arr.push(f);
    byId.set(f.id, arr);
  }
  return byId;
}

function byTarget(fs: Finding[]): Map<string, { status: number; cause?: string; suggest?: string; pages: Set<string> }> {
  const m = new Map<string, { status: number; cause?: string; suggest?: string; pages: Set<string> }>();
  for (const f of fs) {
    const broken = (f.data?.broken as BrokenLink[] | undefined) ?? [];
    const redirected = (f.data?.redirected as { url: string; finalUrl: string }[] | undefined) ?? [];
    for (const b of broken) {
      const e = m.get(b.url) ?? { status: b.status, cause: b.cause, suggest: b.suggest, pages: new Set<string>() };
      e.pages.add(f.url);
      m.set(b.url, e);
    }
    for (const r of redirected) {
      const e = m.get(r.url) ?? { status: 301, cause: "redirect", suggest: r.finalUrl, pages: new Set<string>() };
      e.pages.add(f.url);
      m.set(r.url, e);
    }
  }
  return m;
}

export interface ReportOptions {
  /** List every row instead of the first 25 per check */
  full?: boolean;
}

export function renderReport(result: CrawlResult, opts: ReportOptions = {}): string {
  const { context: ctx, findings, summary } = result;
  const origin = ctx.origin;
  const L: string[] = [];
  const html = ctx.pages.filter((p) => p.status === 200 && /html/i.test(p.contentType));
  const indexable = indexablePages(ctx);
  const home = html.find((p) => new URL(p.url).pathname === "/");

  L.push(`# ShipSEO report: ${origin}`);
  L.push("");
  L.push(
    `Crawled ${summary.pages} pages (${indexable.length} indexable) in ${(summary.durationMs / 1000).toFixed(1)}s on ${ctx.startedAt.slice(0, 16).replace("T", " ")} UTC.` +
      (summary.partial ? ` **Partial crawl:** ${summary.partial}.` : ""),
  );
  L.push("");
  L.push(`**${summary.findings} findings.** ${summary.safeFixes} can be fixed safely today, ${summary.findings - summary.safeFixes} need a decision.`);
  L.push("");

  // Site profile
  const sections = new Map<string, number>();
  for (const p of html) sections.set(section(p.url), (sections.get(section(p.url)) ?? 0) + 1);
  const topSections = [...sections.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const inSitemap = indexable.filter((p) => p.inSitemap).length;
  const aiRobots = ctx.robots.found
    ? `search agents ${findings.some((f) => f.id === "ai.bots-blocked") ? "blocked" : findings.some((f) => f.id === "ai.pages-blocked-for-ai") ? "partly blocked" : "allowed"} in robots.txt, training crawlers ${findings.some((f) => f.id === "ai.training-bots-blocked") ? "blocked" : "allowed"}`
    : "no robots.txt";
  const aiEdge = ctx.uaProbe.default === undefined ? "" : findings.some((f) => f.id === "ai.bots-blocked-at-edge") ? ", blocked at the edge" : ", allowed at the edge";
  L.push("## Site");
  L.push("");
  L.push(`- Platform: ${home?.framework ?? html.find((p) => p.framework)?.framework ?? "not detected"}${home?.generator ? ` (generator: ${home.generator})` : ""}`);
  L.push(`- Sections crawled: ${topSections.map(([s, n]) => `${s} ${n}`).join(", ")}`);
  L.push(`- Sitemap: ${ctx.sitemap.found ? `${ctx.sitemap.urlCount} URLs${ctx.sitemap.valid ? "" : " (invalid)"}, ${ctx.sitemap.lastmodCount ? "with" : "no"} lastmod; ${inSitemap} of ${indexable.length} crawled indexable pages are listed` : "not found"}`);
  L.push(`- robots.txt: ${ctx.robots.found ? `${ctx.robots.groups.length} groups, ${ctx.robots.sitemaps.length} Sitemap line${ctx.robots.sitemaps.length === 1 ? "" : "s"}` : "not found"}`);
  L.push(`- AI crawlers: ${aiRobots}${aiEdge}; llms.txt ${ctx.llmsTxt.found ? `present (${ctx.llmsTxt.linkCount} links)` : "missing"}`);
  if (ctx.originVariants.length) {
    const bad = ctx.originVariants.filter((v) => v.hops > 1 || v.status !== 200 || v.finalUrl.replace(/\/$/, "") !== origin);
    L.push(`- Origin variants (http, www): ${bad.length ? `${bad.length} of ${ctx.originVariants.length} need a redirect fix` : "all reach the site in one hop"}`);
  }
  if (ctx.crawl.linkTargets) L.push(`- Internal link targets checked: ${ctx.crawl.linkTargetsChecked} of ${ctx.crawl.linkTargets}`);
  const off = ctx.crawl.offsiteRedirects ?? 0;
  const refusedOther = ctx.crawl.refusedRequests - off;
  const parts: string[] = [];
  if (off) parts.push(`${off} redirect${off === 1 ? "" : "s"} left the site and ${off === 1 ? "was" : "were"} not followed`);
  if (refusedOther) parts.push(`${refusedOther} off-site request${refusedOther === 1 ? "" : "s"} refused`);
  L.push(`- Hosts contacted: ${ctx.crawl.allowedHosts.join(", ")}${parts.length ? `; ${parts.join("; ")}` : "; nothing off-site"}`);
  L.push("");

  if (result.deep) {
    L.push("## Deep checks");
    L.push("");
    L.push(`Budget $${result.deep.budgetUsd.toFixed(2)}. Your keys, your spend; nothing was sent anywhere except to the providers below.`);
    L.push("");
    L.push("| Provider | Ran | Requests | Spent | Findings | Notes |");
    L.push("|---|---|---:|---:|---:|---|");
    for (const d of result.deep.providers) L.push(`| ${d.provider} | ${d.ran ? "yes" : "no"} | ${d.requests} | ${d.usdSpent ? `$${d.usdSpent.toFixed(3)}` : "free"} | ${d.findings} | ${d.notes.slice(0, 3).join("; ").replace(/\|/g, "\\|")}${d.notes.length > 3 ? ` (+${d.notes.length - 3} more)` : ""} |`);
    L.push("");
  } else {
    L.push("Deeper checks (real Core Web Vitals, rankings, AI search citations) are available with your own keys: run `shipseo connect`.");
    L.push("");
  }

  const byId = groupById(findings);
  const rows = [...byId.entries()].map(([id, fs]) => ({ id, fs, sev: fs[0].severity, safe: fs[0].fix.safe, scope: scopeOf(fs, ctx.pages) }));
  const order = (a: (typeof rows)[0], b: (typeof rows)[0]) => SEV_RANK[a.sev] - SEV_RANK[b.sev] || b.fs.length - a.fs.length;

  const actionTable = (title: string, rs: typeof rows, intro: string) => {
    L.push(`## ${title}`);
    L.push("");
    if (!rs.length) {
      L.push("Nothing here.");
      L.push("");
      return;
    }
    L.push(intro);
    L.push("");
    L.push("| Check | Severity | Scope | Fix |");
    L.push("|---|---|---|---|");
    for (const r of rs.sort(order)) L.push(`| \`${r.id}\` | ${r.sev} | ${r.scope.label} | ${r.fs[0].fix.recipe.replace(/\|/g, "\\|")} |`);
    L.push("");
  };

  actionTable("Ship today", rows.filter((r) => r.safe), "Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.");
  actionTable(
    "Needs a decision",
    rows.filter((r) => !r.safe && r.sev !== "low"),
    "Changes an existing value or a policy. The recipe is the recommendation; the owner decides.",
  );
  actionTable("Low priority", rows.filter((r) => !r.safe && r.sev === "low"), "Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.");

  // Passed
  const fired = new Set(byId.keys());
  const passed = allChecks.map((c) => c.id).filter((id) => !fired.has(id));
  L.push("## Passed");
  L.push("");
  L.push(`${passed.length} of ${allChecks.length} checks found nothing:`);
  L.push("");
  for (const id of passed) L.push(`- ${LABELS[id] ?? id}`);
  L.push("");

  // Severity table
  L.push("## Counts");
  L.push("");
  L.push("| Severity | Findings |");
  L.push("|---|---:|");
  for (const s of SEV) L.push(`| ${s} | ${summary.bySeverity[s]} |`);
  L.push("");

  // Details
  L.push("## Details");
  L.push("");
  const cap = opts.full ? Infinity : 25;
  for (const r of rows.sort(order)) {
    L.push(`### \`${r.id}\` (${r.sev}, ${r.fs.length}, ${r.scope.label})`);
    L.push("");
    L.push(`**Fix:** ${r.fs[0].fix.recipe}`);
    L.push("");
    L.push(`**Verify:** ${r.fs[0].verify}`);
    L.push("");
    if (r.id.startsWith("links.")) {
      const targets = [...byTarget(r.fs).entries()].sort((a, b) => b[1].pages.size - a[1].pages.size);
      L.push(`By target (${targets.length} distinct URLs explain ${r.fs.length} pages):`);
      L.push("");
      L.push("| Target | Status | Cause | Replacement | Linked from |");
      L.push("|---|---|---|---|---:|");
      for (const [t, e] of targets.slice(0, cap)) L.push(`| \`${shortUrl(t, origin)}\` | ${e.status || "no response"} | ${e.cause ?? ""} | ${e.suggest ? `\`${shortUrl(e.suggest, origin)}\`` : ""} | ${e.pages.size} |`);
      if (targets.length > cap) L.push(`| and ${targets.length - cap} more | | | | |`);
      L.push("");
    }
    const shown = r.fs.slice(0, cap);
    for (const f of shown) L.push(`- \`${shortUrl(f.url, origin)}\`${f.noindex ? " (noindex)" : ""}: ${f.evidence}`);
    if (r.fs.length > shown.length) L.push(`- and ${r.fs.length - shown.length} more (run with --full)`);
    L.push("");
  }

  if (!findings.length) {
    L.push("No findings. Nothing to ship.");
    L.push("");
  }

  return L.join("\n");
}
