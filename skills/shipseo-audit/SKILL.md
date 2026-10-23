---
name: shipseo-audit
description: "Run the ShipSEO crawl on a live site and turn the findings into a fix plan or a standalone report. Use when the user asks for an SEO audit, SEO check, crawl, technical SEO report, or wants to know what is wrong with a site's titles, descriptions, canonicals, sitemap, robots.txt, structured data, links or AI crawler access, without necessarily changing the repo. Step 1 of the shipseo loop."
user-invocable: true
argument-hint: "<url> [--max n]"
license: MIT
metadata:
  author: nate-dawg-519
  version: "0.1.0"
---

# ShipSEO audit

Run the crawl, read the findings, decide what to fix. The crawler finds facts; you supply the judgement.

## Run

```bash
npx -y shipseo crawl <url> --out shipseo --max 500
```

Takes under a minute for most sites. Writes `shipseo/before.json` (every page, every finding) and `shipseo/report.md` (grouped by check, with the recipe and verification for each).

Use `--max 50` for a first look at a large site, then widen. Use `--concurrency 3` if the site rate-limits.

## Read the findings

`before.json` has `findings[]`. Each one:

| Field | Meaning |
|---|---|
| `id` | Stable check id, `area.problem`. Group by this. |
| `severity` | critical, high, medium, low. Critical means pages cannot be indexed. |
| `url` | The page the finding is about. |
| `evidence` | What was observed, checkable in view-source. |
| `data` | Supporting values: the current title, the broken links, the duplicate set. |
| `fix.recipe` | What to change. |
| `fix.safe` | `true` when the fix cannot hurt rankings (adding a missing tag, fixing a broken link). |
| `verify` | What the re-crawl checks. |

`context.pages[]` has the full parse of every page (title, description, h1s, canonical, jsonLd, internalLinks, wordCount) so you can write metadata from the page's own content without fetching again.

## Decide the scope

In `review` mode (default): every `safe: true` finding is in scope. Unsafe findings are listed in the PR under "Needs a decision" with the recipe, not applied.

In `merge` mode: safe findings plus unsafe ones where the right answer is clear from the evidence (a 97-character title gets trimmed, a redirect chain gets collapsed). Still never apply policy decisions (`ai.bots-blocked`, `robots.noindex-in-sitemap`, `canonical.mismatch` where both pages have traffic) without the user.

Cap a single run at 50 pages of metadata edits. A PR touching 300 files is not reviewable. Prefer fixing a template once over fixing 300 pages once each: if 300 pages lack a description, the fix is in the layout or the generator, not in 300 files.

Write the chosen keys to `shipseo/attempted.json`:

```json
["meta.description.missing https://example.com/pricing", "canonical.missing https://example.com/about"]
```

## Report only

When there is no repo, or the user asked for an audit, hand over `shipseo/report.md` and summarise in this shape:

```
<n> pages crawled, <n> findings. <n> can be fixed safely today.
Top three by impact:
1. <id> on <n> pages: <one-line evidence>. Fix: <recipe>.
2. ...
3. ...
Needs a decision: <ids>
```

No scores out of 100. No "overall grade". Counts, evidence, recipes.

## Reading the site context

Before writing any metadata, read the home page and two representative pages from `context.pages[]`. Note the brand name as the site writes it, the title pattern it already uses (`Page | Brand` or `Page - Brand`), the tone of existing descriptions, and the language. Match them. A site that writes `Future Technology | Tech news` does not want `Future Technology - Tech News`.
