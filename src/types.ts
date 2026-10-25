export type Severity = "critical" | "high" | "medium" | "low";

export type FixKind =
  | "metadata"
  | "redirect"
  | "robots"
  | "sitemap"
  | "schema"
  | "links"
  | "content"
  | "html";

export interface Fix {
  kind: FixKind;
  recipe: string;
  /** True when applying the fix cannot make rankings worse. */
  safe: boolean;
}

export interface Finding {
  /** Stable id in the form area.problem */
  id: string;
  severity: Severity;
  url: string;
  evidence: string;
  data?: Record<string, unknown>;
  fix: Fix;
  verify: string;
}

export interface JsonLdBlock {
  raw: string;
  parsed: unknown | null;
  error?: string;
}

export interface PageData {
  url: string;
  /** URL as originally requested, before any redirects */
  requestedUrl: string;
  status: number;
  redirectChain: string[];
  contentType: string;
  fetchMs: number;
  title: string | null;
  description: string | null;
  h1s: string[];
  /** Canonical resolved to an absolute URL */
  canonical: string | null;
  /** Canonical exactly as written in the HTML */
  canonicalRaw: string | null;
  robotsMeta: string | null;
  xRobotsTag: string | null;
  lang: string | null;
  viewport: string | null;
  og: { title: string | null; description: string | null; image: string | null };
  jsonLd: JsonLdBlock[];
  internalLinks: string[];
  externalLinkCount: number;
  imagesTotal: number;
  imagesMissingAlt: string[];
  wordCount: number;
  htmlBytes: number;
  inSitemap: boolean;
  error?: string;
}

export interface RobotsGroup {
  userAgents: string[];
  allow: string[];
  disallow: string[];
}

export interface RobotsTxt {
  found: boolean;
  status: number;
  raw: string;
  groups: RobotsGroup[];
  sitemaps: string[];
}

export interface SitemapInfo {
  found: boolean;
  urlsTried: string[];
  source: string | null;
  valid: boolean;
  error?: string;
  urls: string[];
}

export interface SiteContext {
  /** Origin of the live site, used as the identity of pages in findings */
  origin: string;
  /** Origin actually fetched (differs when --base is used to re-check a local build) */
  fetchOrigin: string;
  startedAt: string;
  robots: RobotsTxt;
  sitemap: SitemapInfo;
  llmsTxt: { found: boolean; status: number };
  pages: PageData[];
  /** Status of every internal link target we touched, including non-page assets */
  linkStatus: Record<string, number>;
}

export interface CrawlResult {
  shipseo: string;
  context: SiteContext;
  findings: Finding[];
  summary: {
    pages: number;
    findings: number;
    bySeverity: Record<Severity, number>;
    safeFixes: number;
    durationMs: number;
  };
}

export interface CrawlOptions {
  url: string;
  max?: number;
  concurrency?: number;
  base?: string;
  urls?: string[];
  userAgent?: string;
  timeoutMs?: number;
  /** Pause between requests in ms. Forces concurrency 1. For sites that rate-limit. */
  delayMs?: number;
  log?: (msg: string) => void;
}

export interface Check {
  id: string;
  run: (ctx: SiteContext) => Finding[];
}
