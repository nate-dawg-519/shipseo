# GEO: being found and cited by AI search

What ShipSEO checks for generative engine optimisation (GEO), and what is planned next. Items marked **(guess)** are judgement calls without hard evidence yet.

## What the crawler checks now

| Check | What it catches |
|---|---|
| `ai.bots-blocked` | AI search and user-fetch agents blocked from the whole site, including a `Disallow: /` they inherit from `User-agent: *` |
| `ai.pages-blocked-for-ai` | Pages Google may crawl but an AI agent may not. Usually a named agent group that replaced the `*` rules by accident |
| `ai.training-bots-blocked` | Training crawlers blocked. Low severity, always a decision for the owner |
| `ai.bots-blocked-at-edge` | A CDN or WAF returning 403 to AI user agents while robots.txt says yes. Now probes OAI-SearchBot and Claude-SearchBot as well |
| `ai.snippet-blocked` | `nosnippet` or `max-snippet:0` (meta robots, meta googlebot, X-Robots-Tag), which keeps a page out of Google AI Overviews and AI Mode |
| `ai.content-unstructured` | 600+ words with fewer than two h2 or h3 headings: nothing self-contained for an answer engine to quote **(guess: thresholds)** |
| `ai.llms-txt-missing`, `ai.llms-txt-thin` | No llms.txt, or one with no H1 or links |
| `schema.org-no-sameas` | Home page Organization or Person with no `sameAs`, so engines cannot tie the site to its other profiles |
| `schema.article-incomplete` | Article JSON-LD without headline, dates or author (freshness and authorship signals) |

Search agents vs training crawlers: blocking `GPTBot`, `ClaudeBot` or `Google-Extended` does not stop ChatGPT search, Claude search or AI Overviews from citing a page; those use `OAI-SearchBot`, `Claude-SearchBot` and Googlebot. So the old `ai.bots-blocked` now looks at search agents only, and training blocks are reported separately as a choice.

## Next (not built yet)

1. **llms.txt quality**: fetch each link in llms.txt and flag 404s and pages that are noindex. Cheap, high trust.
2. **AI agent group diff**: show the exact robots.txt lines a fix would add, per framework (Next.js `app/robots.ts`, Astro, static).
3. **Answer-first openings** **(guess)**: flag long pages whose first paragraph after the h1 is over ~80 words or has no sentence that names the subject. Needs care to avoid noise; behind a flag first.
4. **Entity consistency**: same name and description across `<title>`, `og:site_name`, Organization `name` and llms.txt H1.
5. **Freshness**: `dateModified` in JSON-LD older than the sitemap `lastmod` for the same URL.
6. **Deep mode already covers citations** (`ai.not-cited`, `ai.overview-not-cited` with the user's own keys). Next step is trends over time once scheduled runs land.
