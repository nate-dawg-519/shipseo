import type { RobotsGroup, RobotsTxt } from "./types.js";

/** Google reads the first 500 KiB of a robots.txt and ignores the rest, so ShipSEO does too. */
const MAX_ROBOTS_CHARS = 500 * 1024;

export function parseRobots(text: string, status: number): RobotsTxt {
  const raw = text.slice(0, MAX_ROBOTS_CHARS);
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  let current: RobotsGroup | null = null;
  let lastWasUa = false;

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.split("#", 1)[0].trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();

    if (key === "user-agent") {
      if (!current || !lastWasUa) {
        current = { userAgents: [], allow: [], disallow: [] };
        groups.push(current);
      }
      current.userAgents.push(value.toLowerCase());
      lastWasUa = true;
      continue;
    }
    lastWasUa = false;
    if (key === "sitemap") {
      sitemaps.push(value);
      continue;
    }
    if (!current) continue;
    if (key === "allow") current.allow.push(value);
    if (key === "disallow") current.disallow.push(value);
  }

  return { found: status === 200, status, raw, groups, sitemaps };
}

/**
 * The rules that apply to a user agent (RFC 9309). The most specific matching name wins, and every group carrying
 * that name counts as one group: Cloudflare, for example, puts its own "User-agent: *" group above the site's.
 */
function groupFor(robots: RobotsTxt, ua: string): RobotsGroup | null {
  const want = ua.toLowerCase();
  let name = "*";
  for (const g of robots.groups) for (const u of g.userAgents) if (u && u !== "*" && want.includes(u) && (name === "*" || u.length > name.length)) name = u;
  return groupNamed(robots, name);
}

/** Every group for one exact name, combined. */
function groupNamed(robots: RobotsTxt, name: string): RobotsGroup | null {
  const same = robots.groups.filter((g) => g.userAgents.includes(name));
  if (same.length < 2) return same[0] ?? null;
  return { userAgents: [name], allow: same.flatMap((g) => g.allow), disallow: same.flatMap((g) => g.disallow) };
}

/**
 * Does a robots.txt pattern match the start of this path? "*" stands for any run of characters and a final "$" for the
 * end of the path. Each piece is looked for once, left to right: a regular expression built from "/*a*a*a*b" can take
 * minutes on a long path, and the pattern comes from whoever runs the site.
 */
export function matchesPattern(pattern: string, path: string): boolean {
  const toEnd = pattern.endsWith("$");
  const parts = (toEnd ? pattern.slice(0, -1) : pattern).split("*");
  if (!path.startsWith(parts[0])) return false;
  let at = parts[0].length;
  if (parts.length === 1) return !toEnd || at === path.length;
  const last = parts.pop()!;
  for (const part of parts.slice(1)) {
    const i = path.indexOf(part, at);
    if (i < 0) return false;
    at = i + part.length;
  }
  return toEnd ? path.length - last.length >= at && path.endsWith(last) : path.indexOf(last, at) >= 0;
}

/** The rule that decides access for this URL (the longest match, Allow on a tie), or null when nothing matches. */
export function decidingRule(robots: RobotsTxt, url: string, ua = "googlebot"): { allow: boolean; rule: string } | null {
  if (!robots.found) return null;
  const g = groupFor(robots, ua);
  if (!g) return null;
  let path = url;
  try {
    const u = new URL(url);
    path = u.pathname + u.search;
  } catch {
    /* not a full URL: match it as given */
  }
  let best: { allow: boolean; rule: string } | null = null;
  // Length first: it is cheap, and most rules lose on it.
  for (const p of g.allow) if (p && (!best || p.length > best.rule.length) && matchesPattern(p, path)) best = { allow: true, rule: p };
  for (const p of g.disallow) if (p && (!best || p.length > best.rule.length) && matchesPattern(p, path)) best = { allow: false, rule: p };
  return best;
}

/** Google style longest-match rule. Returns true when the path may be fetched. */
export function isAllowed(robots: RobotsTxt, url: string, ua = "googlebot"): boolean {
  return decidingRule(robots, url, ua)?.allow ?? true;
}

/** Does the file fully disallow this user agent (Disallow: / with no overriding allow)? */
export function isFullyBlocked(robots: RobotsTxt, ua: string): boolean {
  if (!robots.found) return false;
  const g = groupNamed(robots, ua.toLowerCase());
  if (!g) return false;
  return g.disallow.includes("/") && !g.allow.some((a) => a === "/" || a === "/*");
}
