<div align="center">

<a href="https://nate-dawg-519.github.io/shipseo/"><img src="site/favicon.svg" width="72" height="72" alt="ShipSEO logo"></a>

# ShipSEO

**Every SEO tool produces a report. ShipSEO produces a pull request.**

Free, open source technical SEO for your repository: crawl, fix, re-crawl to prove it, ship.

[![CI](https://github.com/nate-dawg-519/shipseo/actions/workflows/ci.yml/badge.svg)](https://github.com/nate-dawg-519/shipseo/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/shipseo?color=1c7440&label=npm)](https://www.npmjs.com/package/shipseo)
[![Node](https://img.shields.io/badge/node-%E2%89%A522-1c7440)](https://nodejs.org/)
[![Licence](https://img.shields.io/github/license/nate-dawg-519/shipseo?color=1c7440&label=licence)](LICENSE)
[![Checks](https://img.shields.io/badge/checks-44%20tested-1c7440)](https://nate-dawg-519.github.io/shipseo/guide/#checks)

[Website](https://nate-dawg-519.github.io/shipseo/) · [Guide](https://nate-dawg-519.github.io/shipseo/guide/) · [Quick start](#quick-start) · [Checks](#checks) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

</div>

---

ShipSEO is a crawler and a set of agent skills for Claude Code, Cursor and Codex. It crawls a live site, finds technical SEO problems with evidence, fixes them in the site's repository, rebuilds, re-crawls to prove each fix, and opens one pull request whose body is a before/after table.

```
$ npx shipseo check https://example.com
60 pages, 14 findings (critical 1, high 4, medium 6, low 3), 9 safe fixes
wrote shipseo/before.json and shipseo/report.md

> /shipseo https://example.com
Opened PR #42: seo: 9 fixes across 31 pages (shipseo)
```

Built and tested on a 600-page production site. The first real run found 61 dead internal links, 17 wrong path prefixes and 333 leaked tracking tags in the article sources, and the fix was four lines in the generator. It has since been run against 20 public sites (Next.js, Astro, Svelte, Hugo, Docusaurus, WordPress, Shopify, Squarespace, Webflow, GOV.UK, the NHS, MDN, Stripe and more): 3,000 pages, no crashes, and [a write-up of what it found and what it got wrong](docs/proof/20-sites.md).

## Quick start

A report on any site, with nothing to install but Node 22 or later:

```bash
npx shipseo check https://your-site.com
```

The fixes, as one verified pull request, from your site's repository in Claude Code, Cursor or Codex:

```
npx skills add nate-dawg-519/shipseo
/shipseo https://your-site.com
```

The [guide](https://nate-dawg-519.github.io/shipseo/guide/) walks through every mode, flag and check.

## Why this exists

Audit tools hand you a list. Then someone has to find where each title lives in the codebase, change it, deploy, and check it worked. That second half is the actual work, and it is where most SEO recommendations go to die.

ShipSEO does the second half. Three rules make it different:

1. **Every finding carries a fix recipe and a verification test.** A check that cannot say how to fix the problem and how to prove it is fixed does not ship.
2. **Fixes are verified, not assumed.** The PR opens only after the site has been rebuilt and re-crawled locally and the finding no longer fires. Regressions block the PR.
3. **Metadata, not prose.** It changes titles, descriptions, canonicals, robots directives, sitemaps, redirects, structured data, alt text, Open Graph and `llms.txt`. It never rewrites your copy unless you ask.

No Python. No headless browser. No API keys. Node 22 or later and the site itself.

## Four ways to use it

| | Who it's for | What you get |
|---|---|---|
| **Check** `shipseo check <url>` | Anyone, no repo needed | A report: ship today, needs a decision, passed. Changes nothing |
| **Fix** `/shipseo <url>` | Developers with the site's repo | One pull request with the before/after proof |
| **Watch** `shipseo init <url>` | Teams who deploy often | A GitHub Actions workflow: comment on every PR, fail the build on regressions. See [docs/WATCH.md](docs/WATCH.md) |
| **Deep** `shipseo connect` | Anyone who wants more than the free checks | Rankings, Core Web Vitals and AI search citations with your own keys, cheapest first |

Run `shipseo` on its own and it asks which you want.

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
npx shipseo check https://example.com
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
| `shipseo check <url>` | Crawl, run every check, write `before.json` and `report.md` (`crawl` still works) |
| `shipseo recheck <url> --base http://localhost:3100` | Fetch every URL from the baseline from a local build (any port), report them as the live site, write `after.json` |
| `shipseo diff before.json after.json --attempted attempted.json` | Markdown table: fixed, fixed elsewhere, still open, new, borderline, not re-checked |
| `shipseo checks` | List every check id |
| `shipseo init <url>` | Write `.shipseo.json` (defaults for every command) and the Watch workflow into the repo. Never overwrites without `--force` |

Options: `--max 500`, `--concurrency 8`, `--delay 500`, `--out shipseo`, `--profile news`, `--budget 1.00`, `--estimate`, `--no-deep`, `--full`, `--json`, `--quiet`. Any of these, and the URL, can be set once in `.shipseo.json`; after `shipseo init https://example.com`, plain `shipseo check` does the right thing. Exit code 2 means the origin was unreachable and nothing was written; a partial crawl (hit `--max`, sampled sitemap) is flagged in the summary and the report, never passed off as complete.

A 600-page site crawls in under 30 seconds. The crawler starts from the sitemap and the home page, follows internal links breadth-first, and status-checks every internal link target it finds.

## Checks

44 checks. Each one has a fixture test that makes it fire and a clean fixture that makes it stay silent.

| Area | Checks |
|---|---|
| HTTP | non-200 pages in the sitemap or linked, redirect chains, mixed host or scheme in internal links, http and www variants that take more than one hop |
| Titles | missing, duplicate, too long or short, generic |
| Descriptions | missing, duplicate, too long or short |
| Headings | missing h1, multiple h1 |
| Canonicals | missing, relative, mismatched (loops, non-200 targets, sitemap conflicts) |
| Indexing | noindex pages in the sitemap, robots-blocked pages in the sitemap, no Sitemap line, declared sitemap that 404s, sitemap missing, invalid, no lastmod, orphan pages (pagination excluded) |
| Links | broken internal links, with the cause (tracking suffix, wrong path, deleted) and a replacement URL when the crawl can tell; internal links through redirects |
| Structured data | invalid JSON-LD, missing `@context`, no Organization or WebSite on the home page |
| HTML | missing Open Graph, og:image that 404s, `lang`, viewport, thin server HTML, images without alt or without width and height |
| International | hreflang codes, self-reference, reciprocity and dead alternates (only on sites that use hreflang) |
| AI search | citation bots blocked in robots.txt (GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, Google-Extended), bots blocked at the edge (home page fetched as each bot and compared), `llms.txt` missing or thin |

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

`fix.safe` is true when the change cannot make rankings worse (adding a missing tag, fixing a broken link). Unsafe findings are listed in the PR under "Needs a decision" unless you run in merge mode or approve them. Title, description and thin-content checks skip `noindex` pages; structural checks keep them and set `noindex: true` on the finding.

The report leads with actions, not findings: **Ship today** (safe), **Needs a decision**, **Low priority**, then what passed. Each row says whether the problem is one template or a handful of pages, so 300 article pages with no description becomes "template: /article/ (300 of 300 pages)" and one fix, not 300. Link findings are also grouped by target, since a dozen dead URLs usually explain every affected page.

## Privacy and security

ShipSEO only ever contacts the site you point it at (and your local build, if you pass `--base`). No telemetry, no analytics, no account, nothing sent to the authors. Every request goes through a host allowlist in the crawler, so anything off-site is refused before it is sent and counted in the report. Provider keys, when you add them, go to that provider alone and are scrubbed from every report, log and error. Reports are files in a folder you choose. Details and how to report a problem: [SECURITY.md](SECURITY.md).

One honest caveat: when you run the skills through an AI coding agent, the agent reads the crawl results and sends them to its model provider as part of the session. The CLI on its own sends nothing anywhere.

## Frameworks

The fix skill knows where metadata lives in Next.js (app and pages router), Astro, SvelteKit, Hugo, Jekyll, Eleventy, plain HTML and custom generators. WordPress sites get a report with recipes, since the fixes live in the database. See [`skills/shipseo/references/frameworks.md`](skills/shipseo/references/frameworks.md).

## How it compares

| | ShipSEO | claude-seo | seo-skills (Illyism) |
|---|---|---|---|
| Output | A verified pull request | Audit reports, scores, PDFs | Rewritten copy and plans |
| Runtime | Node, no browser | Python venv, Playwright, Chromium | None (prompts) |
| Checks are tested | 44, each with fire and silent fixtures (112 tests) | 1,000+ tests across 26 skills | No |
| Works in Cursor and Codex | Yes | Claude Code only | Yes |
| Breadth | Technical SEO and AI crawler access | Everything, including local, e-commerce, Google APIs | Content and copywriting |

If you want a broad audit with Core Web Vitals, local SEO and Search Console data, use [claude-seo](https://github.com/AgriciDaniel/claude-seo). If you want the fixes shipped, use this.

## Roadmap

- v0.4: scheduled runs with state in the repo, trend since last run, GSC coverage import and Indexing API push
- v0.5: content checks that need a model (intent match, duplicate paragraphs), kept behind a flag

Not planned: backlinks, rank tracking, anything that needs a paid API to be useful.

## What will not change

Check ids, the finding shape, `before.json`, the finding key, CLI commands and exit codes, the Action's inputs and the `SHIPSEO_*` variables are frozen from 1.0 and only change with a major version. The full list is in [docs/CONTRACT.md](docs/CONTRACT.md); a test fails the build if any of it drifts.

## Contributing

Bug reports, false positives, framework notes and new checks are all welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get set up, and the [code of conduct](CODE_OF_CONDUCT.md). For help, see [SUPPORT.md](SUPPORT.md). Security problems go through [SECURITY.md](SECURITY.md), never a public issue.

## Development

```bash
npm install
npm test          # vitest, fixture sites served on localhost
npm run build     # tsc to dist/
npm run dev -- crawl https://example.com
```

The crawler is `src/crawler.ts`. Checks live in `src/checks/`, one file per area, each exporting an array of `{ id, run(ctx) }`. Add a check, add it to both fixtures in `tests/fixtures/sites.ts`, add its id to `EXPECTED_ON_BAD`. The full steps are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[Apache License 2.0](LICENSE). Free to use, change and share, for personal or commercial work, with an explicit patent grant. Keep the licence and [NOTICE](NOTICE) with copies you share, and do not use the ShipSEO name or logo to suggest your fork or product is ShipSEO or endorsed by it ([name and logo policy](TRADEMARKS.md)).
