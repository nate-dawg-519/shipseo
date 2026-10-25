import { isFullyBlocked } from "../robots.js";
import type { Check } from "../types.js";
import { finding } from "./helpers.js";

export const AI_BOTS = ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "OAI-SearchBot", "anthropic-ai", "Claude-Web", "Applebot-Extended", "Bytespider", "CCBot"];

/** The bots that matter for being cited in AI answers. Blocking training bots is a legitimate choice, so only these are flagged. */
const CITATION_BOTS = ["GPTBot", "ClaudeBot", "PerplexityBot", "OAI-SearchBot", "Google-Extended"];

export const aiChecks: Check[] = [
  {
    id: "ai.bots-blocked",
    run(ctx) {
      if (!ctx.robots.found) return [];
      const blocked = CITATION_BOTS.filter((b) => isFullyBlocked(ctx.robots, b));
      if (!blocked.length) return [];
      return [
        finding(
          "ai.bots-blocked",
          "medium",
          new URL("/robots.txt", ctx.origin).toString(),
          `robots.txt fully blocks ${blocked.join(", ")}, so the site cannot be cited in those AI answers`,
          {
            kind: "robots",
            recipe:
              "If being cited by AI search matters, remove the Disallow: / for these agents. Keep blocks on pure training crawlers (CCBot, Bytespider) if you prefer. This is a policy decision, confirm with the owner.",
            safe: false,
          },
          "Re-crawl: none of the citation bots is fully disallowed",
          { blocked, all: AI_BOTS.filter((b) => isFullyBlocked(ctx.robots, b)) },
        ),
      ];
    },
  },
  {
    id: "ai.bots-blocked-at-edge",
    run(ctx) {
      const def = ctx.uaProbe.default;
      if (def === undefined || def !== 200) return [];
      const blocked = Object.entries(ctx.uaProbe)
        .filter(([name, status]) => name !== "default" && status !== 200)
        .map(([name, status]) => ({ name, status }));
      if (!blocked.length) return [];
      return [
        finding(
          "ai.bots-blocked-at-edge",
          "medium",
          ctx.origin + "/",
          `Home page returns 200 to a browser but ${blocked.map((b) => `${b.status || "no response"} to ${b.name}`).join(", ")}. robots.txt is not the whole story: a CDN or WAF rule is blocking AI crawlers.`,
          {
            kind: "robots",
            recipe:
              "Check the CDN bot settings (Cloudflare: Security > Bots > AI bots, or a WAF rule matching these user agents) and allow the crawlers you want citations from. robots.txt cannot override an edge block.",
            safe: false,
          },
          "Re-crawl: home page returns 200 to GPTBot, ClaudeBot and PerplexityBot user agents",
          { blocked, default: def },
        ),
      ];
    },
  },
  {
    id: "ai.llms-txt-missing",
    run(ctx) {
      if (ctx.llmsTxt.found) return [];
      return [
        finding(
          "ai.llms-txt-missing",
          "low",
          new URL("/llms.txt", ctx.origin).toString(),
          `No /llms.txt (${ctx.llmsTxt.status || "no response"}${ctx.llmsTxt.status === 200 ? ", returned HTML not text" : ""})`,
          {
            kind: "content",
            recipe:
              "Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap.",
            safe: true,
          },
          "Re-crawl: /llms.txt returns 200, starts with an H1 and links at least one page",
        ),
      ];
    },
  },
  {
    id: "ai.llms-txt-thin",
    run(ctx) {
      const l = ctx.llmsTxt;
      if (!l.found || (l.startsWithH1 && l.linkCount >= 1)) return [];
      const problems = [!l.startsWithH1 ? "does not start with an H1" : null, l.linkCount < 1 ? "links no pages" : null].filter(Boolean);
      return [
        finding(
          "ai.llms-txt-thin",
          "low",
          new URL("/llms.txt", ctx.origin).toString(),
          `/llms.txt exists (${l.bytes} bytes) but ${problems.join(" and ")}`,
          {
            kind: "content",
            recipe: "Follow the llms.txt shape: `# Site name`, a one-line summary, then `## Section` headings with `- [Title](url): description` lines for the pages that matter.",
            safe: true,
          },
          "Re-crawl: /llms.txt starts with an H1 and links at least one page",
          { startsWithH1: l.startsWithH1, linkCount: l.linkCount },
        ),
      ];
    },
  },
];
