# ShipSEO

**Every SEO tool produces a report. ShipSEO produces a pull request.**

ShipSEO is a crawler and a set of agent skills for Claude Code, Cursor and Codex. It crawls a live site, finds technical SEO problems with evidence, fixes them in the site's repository, rebuilds, re-crawls to prove each fix, and opens one pull request whose body is a before/after table.

```
$ npx shipseo crawl https://example.com
60 pages, 14 findings (critical 1, high 4, medium 6, low 3), 9 safe fixes
wrote shipseo/before.json and shipseo/report.md

> /shipseo https://example.com
Opened PR #42: seo: 9 fixes across 31 pages (shipseo)
```

## Why this exists

Audit tools hand you a list. Then someone has to find where each title lives in the codebase, change it, deploy, and check it worked. That second half is the actual work, and it is where most SEO recommendations go to die.

ShipSEO does the second half. Three rules make it different:

1. **Every finding carries a fix recipe and a verification test.** A check that cannot say how to fix the problem and how to prove it is fixed does not ship.
2. **Fixes are verified, not assumed.** The PR opens only after the site has been rebuilt and re-crawled locally and the finding no longer fires. Regressions block the PR.
3. **Metadata, not prose.** It changes titles, descriptions, canonicals, robots directives, sitemaps, redirects, structured data, alt text, Open Graph and `llms.txt`. It never rewrites your copy unless you ask.

No Python. No headless browser. No API keys. Node 20 and the site itself.

## Install

As a Claude Code plugin:

```
/plugin marketplace add nate-dawg-519/shipseo
/plugin install shipseo@shipseo
```

As skills for Claude Code, Cursor, Codex or any agent that reads `SKILL.md`:

```bash
npx skills add nate-dawg-519/shipseo
```

The crawler on its own:

```bash
npx shipseo crawl https://example.com
```

## Use

In your site's repository, with the live URL:

```
/shipseo https://example.com
```

The agent will:

1. Crawl the live site and write `shipseo/before.json` and `shipseo/report.md`
2. Pick the findings to fix (all safe fixes by default) and write `shipseo/attempted.json`
3. Branch, locate the source of each finding using the framework adapters, apply the recipe
4. Build, serve locally, re-crawl the same URLs, diff against the baseline
5. Open one PR with the diff as the body, plus a "Needs a decision" list for anything it deliberately did not touch

Ship modes: `--mode review` (default) applies only safe fixes and stops at the PR. `--mode merge` also applies judgement fixes and merges when CI is green.

For a report with no repo changes: `/shipseo-audit https://example.com`.

## The CLI

| Command | Does |
|---|---|
| `shipseo crawl <url>` | Crawl, run every check, write `before.json` and `report.md` |
| `shipseo recheck <url> --base http://localhost:3100` | Fetch the same URLs from a local build, report them as the live site, write `after.json` |
| `shipseo diff before.json after.json --attempted attempted.json` | Markdown table: fixed, fixed elsewhere, still open, new |
| `shipseo checks` | List every check id |

Options: `--max 500`, `--concurrency 8`, `--delay 500`, `--out shipseo`, `--json`, `--quiet`.

A 60-page site crawls in about 15 seconds. The crawler starts from the sitemap and the home page, follows internal links breadth-first, and status-checks every internal link target it finds.

## Checks

32 checks in v0.1. Each one has a fixture test that makes it fire and a clean fixture that makes it stay silent.

| Area | Checks |
|---|---|
| HTTP | non-200 pages in the sitemap or linked, redirect chains, mixed host or scheme in internal links |
| Titles | missing, duplicate, too long or short, generic |
| Descriptions | missing, duplicate, too long or short |
| Headings | missing h1, multiple h1 |
| Canonicals | missing, relative, mismatched (loops, non-200 targets, sitemap conflicts) |
| Indexing | noindex pages in the sitemap, robots-blocked pages in the sitemap, no Sitemap line, sitemap missing, invalid, orphan pages |
| Links | broken internal links |
| Structured data | invalid JSON-LD, missing `@context`, no Organization or WebSite on the home page |
| HTML | missing Open Graph, `lang`, viewport, thin server HTML, images without alt |
| AI search | citation bots blocked in robots.txt (GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, Google-Extended), no `llms.txt` |

Every finding looks like this:

```json
{
  "id": "meta.description.missing",
  "severity": "medium",
  "url": "https://example.com/pricing/",
  "evidence": "No meta description",
  "fix": {
    "kind": "metadata",
    "recipe": "Add a meta description of 120 to 155 characters that states what the page offers and who it is for.",
    "safe": true
  },
  "verify": "Re-crawl: meta description present, 50 to 160 characters, unique across the site"
}
```

`fix.safe` is true when the change cannot make rankings worse (adding a missing tag, fixing a broken link). Unsafe findings are listed in the PR under "Needs a decision" unless you run in merge mode or approve them.

## Frameworks

The fix skill knows where metadata lives in Next.js (app and pages router), Astro, SvelteKit, Hugo, Jekyll, Eleventy, plain HTML and custom generators. WordPress sites get a report with recipes, since the fixes live in the database. See [`skills/shipseo/references/frameworks.md`](skills/shipseo/references/frameworks.md).

## How it compares

| | ShipSEO | claude-seo | seo-skills (Illyism) |
|---|---|---|---|
| Output | A verified pull request | Audit reports, scores, PDFs | Rewritten copy and plans |
| Runtime | Node, no browser | Python venv, Playwright, Chromium | None (prompts) |
| Checks are tested | 32, each with fire and silent fixtures | 1,000+ tests across 26 skills | No |
| Works in Cursor and Codex | Yes | Claude Code only | Yes |
| Breadth | Technical SEO and AI crawler access | Everything, including local, e-commerce, Google APIs | Content and copywriting |

If you want a broad audit with Core Web Vitals, local SEO and Search Console data, use [claude-seo](https://github.com/AgriciDaniel/claude-seo). If you want the fixes shipped, use this.

## Roadmap

- v0.2: hreflang, pagination, `noindex` on paginated and faceted pages, image dimensions, `og:image` existence check
- v0.3: scheduled runs with state in the repo, drift between runs, GSC coverage import
- v0.4: content checks that need a model (intent match, duplicate paragraphs), kept behind a flag

Not planned: backlinks, rank tracking, anything that needs a paid API to be useful.

## Development

```bash
npm install
npm test          # vitest, fixture sites served on localhost
npm run build     # tsc to dist/
npm run dev -- crawl https://example.com
```

The crawler is `src/crawler.ts`. Checks live in `src/checks/`, one file per area, each exporting an array of `{ id, run(ctx) }`. Add a check, add it to both fixtures in `tests/fixtures/sites.ts`, add its id to `EXPECTED_ON_BAD`.

## Licence

MIT. See [LICENSE](LICENSE).
