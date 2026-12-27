import { createHash } from "node:crypto";
import * as cheerio from "cheerio";
import type { CheerioAPI } from "cheerio";
import { limitHtml } from "./html-limits.js";

/**
 * Which build of the site answered a check. Recorded on every run so a fix PR's
 * "Live check after deploy" rows can say what was checked, not just when:
 * a fail on the same build as before the fix means "not shipped yet", and a pass
 * on one build then a fail on a later one means "shipped, then reverted".
 */
export interface BuildInfo {
  /** Build id, commit hash or version the site reports about itself, if it reports one */
  id?: string;
  /** Where the id came from, e.g. `header x-commit`, `meta build-id`, `Next.js buildId` */
  source?: string;
  /** Short hash of the home page's own script and stylesheet paths (same origin, query strings removed). Changes when a bundler emits new hashed files. */
  assets?: string;
  /** Number of asset URLs behind the fingerprint */
  assetCount?: number;
}

/** Response headers that sites and hosts use to say which build answered. Checked in this order. */
export const BUILD_HEADERS = [
  "x-build-id",
  "x-build",
  "x-commit",
  "x-commit-sha",
  "x-commit-id",
  "x-git-sha",
  "x-git-commit",
  "x-git-revision",
  "x-revision",
  "x-release",
  "x-deploy-id",
  "x-deployment-id",
  "x-app-version",
  "x-version",
];

/** `<meta name>` values that carry a build id or commit. Checked in this order. */
export const BUILD_META = [
  "build-id",
  "build",
  "commit",
  "commit-sha",
  "git-sha",
  "git-commit",
  "revision",
  "release",
  "deployment",
  "deploy-id",
  "app-version",
  "version",
];

const clean = (v: string | null | undefined) => {
  const t = (v ?? "").trim();
  // A build id is one short token. Anything longer or with spaces is prose, not an id.
  return t && t.length <= 80 && !/\s/.test(t) ? t : undefined;
};

export function readBuild(headers: Headers | null, html: string, pageUrl: string): BuildInfo {
  const out: BuildInfo = {};
  for (const h of BUILD_HEADERS) {
    const v = clean(headers?.get(h));
    if (v) {
      out.id = v;
      out.source = `header ${h}`;
      break;
    }
  }
  // Untrusted HTML: the same nesting and element limits as page parsing.
  const $ = cheerio.load(limitHtml(html || "").html);
  if (!out.id) {
    for (const name of BUILD_META) {
      const v = clean($(`meta[name="${name}" i], meta[property="${name}" i]`).first().attr("content"));
      if (v) {
        out.id = v;
        out.source = `meta ${name}`;
        break;
      }
    }
  }
  if (!out.id) {
    // Next.js puts its build id in the page data (pages router) or in its static asset paths (both routers).
    const data = $("script#__NEXT_DATA__").first().text();
    const fromData = data.match(/"buildId"\s*:\s*"([^"]{1,80})"/)?.[1];
    const fromPath = html.match(/\/_next\/static\/([A-Za-z0-9_-]{6,64})\/_(?:buildManifest|ssgManifest)\.js/)?.[1];
    const id = clean(fromData ?? fromPath);
    if (id && id !== "development") {
      out.id = id;
      out.source = "Next.js buildId";
    }
  }

  // Fingerprint: the site's own scripts and stylesheets. Bundlers put a content hash in these names,
  // so a new deploy with changed code shows up as a new fingerprint even when the site reports no id.
  let origin = "";
  try {
    origin = new URL(pageUrl).origin;
  } catch {
    /* fingerprint stays empty */
  }
  const assets = new Set<string>();
  $('script[src], link[rel~="stylesheet" i][href], link[rel="modulepreload" i][href]').each((_, el) => {
    const raw = $(el).attr("src") ?? $(el).attr("href");
    if (!raw || !origin) return;
    try {
      const u = new URL(raw, pageUrl);
      // Query strings are left out: cache-busting (?ver=6.4, ?v=1712345) changes them without a new build.
      if (u.origin === origin) assets.add(u.pathname);
    } catch {
      /* skip */
    }
  });
  if (assets.size) {
    out.assets = createHash("sha256").update([...assets].sort().join("\n")).digest("hex").slice(0, 12);
    out.assetCount = assets.size;
  }
  return out;
}

/** One line for reports: `abc123 (header x-commit)`, or the asset fingerprint, or "not reported". */
export function describeBuild(b: BuildInfo | undefined): string {
  if (!b) return "not recorded";
  if (b.id) return `\`${b.id}\` (${b.source})${b.assets ? `, assets \`${b.assets}\`` : ""}`;
  if (b.assets) return `assets \`${b.assets}\` (fingerprint of ${b.assetCount} script and stylesheet URL${b.assetCount === 1 ? "" : "s"}; the site reports no build id)`;
  return "not reported (no build id, and no scripts or stylesheets to fingerprint)";
}

/** Same build? Undefined when either side has nothing to compare. */
export function sameBuild(a: BuildInfo | undefined, b: BuildInfo | undefined): boolean | undefined {
  if (!a || !b) return undefined;
  if (a.id && b.id) return a.id === b.id;
  if (a.assets && b.assets) return a.assets === b.assets;
  return undefined;
}

/**
 * The parts of a page that fixes change, each hashed from its normalised HTML. A site-wide fingerprint moves
 * for reasons unrelated to a fix (a plugin update, a new third-party script); the hash of the element a fix
 * touches moves only when that element does. "absent" when the page has none.
 */
export const ELEMENT_SELECTORS: Record<string, string> = {
  title: "head title",
  description: 'meta[name="description" i]',
  canonical: 'link[rel="canonical" i]',
  robots: 'meta[name="robots" i], meta[name="googlebot" i]',
  h1: "h1",
  og: 'meta[property^="og:" i]',
  jsonld: 'script[type="application/ld+json" i]',
  hreflang: 'link[rel="alternate" i][hreflang]',
  viewport: 'meta[name="viewport" i]',
  lang: "html",
  images: "img",
  tel: 'a[href^="tel:" i]',
};

/**
 * Version of the element-hash method. Every hash is written as `<version>:<hash>`, and the run records the version,
 * the selectors and the rules below, so anyone reading an old table can recompute a hash and tell a real edit from
 * a change in ShipSEO. Bump it whenever a selector or a rule changes.
 */
export const ELEMENT_HASH_VERSION = "e1";
export const ELEMENT_HASH_RULES =
  "Each matched element is rebuilt as: lower-case tag name, then its attributes with lower-case names sorted by name, each value with whitespace runs collapsed to one space and trimmed, then its text with whitespace collapsed (JSON-LD is parsed and re-serialised with sorted keys; html keeps only lang, lower-cased). The rebuilt elements are sorted, joined with newlines, hashed with SHA-256 and cut to 10 hex characters. No match gives `absent`.";

const collapse = (t: string) => t.replace(/\s+/g, " ").trim();

const sortKeys = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(sortKeys) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)).map(([k, x]) => [k, sortKeys(x)])) : v;

function canonicalElement($: CheerioAPI, el: Parameters<CheerioAPI>[0], key: string): string {
  const node = $(el);
  const tag = ((node.prop("tagName") as string | undefined) ?? "").toLowerCase();
  if (key === "lang") return `html lang="${collapse(node.attr("lang") ?? "").toLowerCase()}"`;
  if (key === "jsonld") {
    const raw = node.text();
    try {
      return JSON.stringify(sortKeys(JSON.parse(raw)));
    } catch {
      return collapse(raw);
    }
  }
  const attrs = Object.entries((node.attr() ?? {}) as Record<string, string>)
    .map(([k, v]) => [k.toLowerCase(), collapse(v)] as const)
    .sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0))
    .map(([k, v]) => `${k}="${v}"`);
  const text = collapse(node.text());
  return [tag, ...attrs].join(" ") + (text ? ` | ${text}` : "");
}

export function elementHashes($: CheerioAPI): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, sel] of Object.entries(ELEMENT_SELECTORS)) {
    const parts: string[] = [];
    $(sel).each((_, el) => {
      parts.push(canonicalElement($, el, key));
    });
    const empty = !parts.length || (key === "lang" && parts[0] === 'html lang=""');
    out[key] = `${ELEMENT_HASH_VERSION}:${empty ? "absent" : createHash("sha256").update(parts.sort().join("\n")).digest("hex").slice(0, 10)}`;
  }
  return out;
}

/** Which element a finding's fix touches, by check id. Undefined for site-level checks (robots.txt, sitemaps, redirects). */
export function elementFor(checkId: string): string | undefined {
  if (checkId.startsWith("title.")) return "title";
  if (checkId.startsWith("meta.description.")) return "description";
  if (checkId.startsWith("canonical.")) return "canonical";
  if (checkId === "robots.noindex-conflict" || checkId === "robots.noindex-in-sitemap" || checkId === "ai.snippet-blocked") return "robots";
  if (checkId.startsWith("h1.")) return "h1";
  if (checkId.startsWith("og.")) return "og";
  if (checkId.startsWith("schema.") || checkId === "local.nap-mismatch") return "jsonld";
  if (checkId.startsWith("hreflang.")) return "hreflang";
  if (checkId === "html.viewport-missing") return "viewport";
  if (checkId === "html.lang-missing") return "lang";
  if (checkId.startsWith("images.")) return "images";
  if (checkId === "local.phone-not-tappable") return "tel";
  return undefined;
}

/** A run id that sorts by time and stays unique when two runs start in the same second. */
export function newRunId(startedAt: string): string {
  const stamp = startedAt.replace(/[-:]/g, "").replace(/\.\d+/, "");
  return `${stamp}-${createHash("sha256").update(startedAt + Math.random()).digest("hex").slice(0, 4)}`;
}
