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
    id: "ai.llms-txt-missing",
    run(ctx) {
      if (ctx.llmsTxt.found) return [];
      return [
        finding(
          "ai.llms-txt-missing",
          "low",
          new URL("/llms.txt", ctx.origin).toString(),
          `No /llms.txt (${ctx.llmsTxt.status || "no response"})`,
          {
            kind: "content",
            recipe:
              "Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap.",
            safe: true,
          },
          "Re-crawl: /llms.txt returns 200 and starts with an H1",
        ),
      ];
    },
  },
];
