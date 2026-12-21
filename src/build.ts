import { createHash } from "node:crypto";
import * as cheerio from "cheerio";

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
  /** Short hash of the home page's own script and stylesheet URLs. Changes when a bundler emits new hashed files. */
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
  const $ = cheerio.load(html || "");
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
      if (u.origin === origin) assets.add(u.pathname + u.search);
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
