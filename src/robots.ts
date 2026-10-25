import type { RobotsGroup, RobotsTxt } from "./types.js";

export function parseRobots(raw: string, status: number): RobotsTxt {
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  let current: RobotsGroup | null = null;
  let lastWasUa = false;

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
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

function groupFor(robots: RobotsTxt, ua: string): RobotsGroup | null {
  const want = ua.toLowerCase();
  let star: RobotsGroup | null = null;
  for (const g of robots.groups) {
    if (g.userAgents.some((u) => u !== "*" && want.includes(u))) return g;
    if (g.userAgents.includes("*") && !star) star = g;
  }
  return star;
}

function patternToRegex(pattern: string): RegExp {
  let re = "";
  for (const ch of pattern) {
    if (ch === "*") re += ".*";
    else if (ch === "$") re += "$";
    else re += ch.replace(/[.+?^{}()|[\]\\]/g, "\\$&");
  }
  return new RegExp("^" + re);
}

/** The rule that decides access for this URL, or null when nothing matches. */
export function decidingRule(robots: RobotsTxt, url: string, ua = "googlebot"): { allow: boolean; rule: string } | null {
  if (!robots.found) return null;
  const g = groupFor(robots, ua);
  if (!g) return null;
  const path = (() => {
    try {
      const u = new URL(url);
      return u.pathname + u.search;
    } catch {
      return url;
    }
  })();
  let best: { allow: boolean; rule: string } | null = null;
  for (const p of g.allow) if (p && patternToRegex(p).test(path) && (!best || p.length > best.rule.length)) best = { allow: true, rule: p };
  for (const p of g.disallow)
    if (p && patternToRegex(p).test(path) && (!best || p.length > best.rule.length || (p.length === best.rule.length && !best.allow))) best = { allow: false, rule: p };
  return best;
}

/** Google style longest-match rule. Returns true when the path may be fetched. */
export function isAllowed(robots: RobotsTxt, url: string, ua = "googlebot"): boolean {
  if (!robots.found) return true;
  const g = groupFor(robots, ua);
  if (!g) return true;
  const path = (() => {
    try {
      const u = new URL(url);
      return u.pathname + u.search;
    } catch {
      return url;
    }
  })();
  let best: { allow: boolean; len: number } | null = null;
  for (const p of g.allow) {
    if (p && patternToRegex(p).test(path) && (!best || p.length > best.len)) best = { allow: true, len: p.length };
  }
  for (const p of g.disallow) {
    if (p && patternToRegex(p).test(path) && (!best || p.length > best.len || (p.length === best.len && !best.allow)))
      best = { allow: false, len: p.length };
  }
  return best ? best.allow : true;
}

/** Does the file fully disallow this user agent (Disallow: / with no overriding allow)? */
export function isFullyBlocked(robots: RobotsTxt, ua: string): boolean {
  if (!robots.found) return false;
  const g = robots.groups.find((g) => g.userAgents.some((u) => u === ua.toLowerCase()));
  if (!g) return false;
  return g.disallow.includes("/") && !g.allow.some((a) => a === "/" || a === "/*");
}
