# Proof runs

Real sites, real fixes, the loop run end to end. Each folder holds the baseline (`before.json`), what was attempted, and the after-diff once the loop has run.

## 1. futuretechnologyhq.com (custom static build, 600 pages)

Run on 25 October 2026, by the site's owner, on 0.1.1 with the port fix.

- Before: 79 findings. 16 pages with broken internal links, traced to 61 dead links, 17 wrong path prefixes and 333 leaked `@TrackLink` suffixes in the article sources.
- Fix: four lines in `build.py`.
- After: 64 findings, `links.broken-internal` 16 to 0, no `@TrackLink` left, one borderline threshold flip.
- Re-crawled with 0.2.0 on 25 October after deploy: 0 broken links, 0 redirected internal links.

## 2. 11ty.dev (Eleventy, 227 pages) — prepared, awaiting the build step

The Eleventy documentation site sets `og:url` on every page but has no `rel="canonical"` anywhere: `canonical.missing` on 119 of 120 crawled pages, a template-level problem.

- `before.json`: baseline of the live site, 120 pages sampled from 227.
- `canonical.patch`: the fix, two lines in `src/_includes/layouts/base.njk`, reusing the site's own `productionUrl` filter that already builds `og:url`.
- `attempted.json`: the 119 finding keys the patch addresses.

To finish the loop on a machine that can run the site's build:

```bash
git clone --depth 1 https://github.com/11ty/11ty-website.git && cd 11ty-website
git apply path/to/canonical.patch
npm ci --ignore-scripts && npx @11ty/eleventy --quiet
npx -y serve _site -l 3100 &
shipseo recheck https://www.11ty.dev --base http://localhost:3100 --from path/to/before.json --out shipseo
shipseo diff path/to/before.json shipseo/after.json --attempted path/to/attempted.json
```

Expected: `canonical.missing` moves from "still open" to "fixed" for all 119 pages, nothing new. Then the diff is the body of a pull request to `11ty/11ty-website`.

## 3. wordpress.org (WordPress, report only)

WordPress sites keep titles and metadata in the database, so ShipSEO reports and hands over recipes rather than editing a repo. Crawled 150 pages on 25 October 2026: 88 findings, none critical; the notable ones were duplicate descriptions across localised pages and images without dimensions. Report-only mode is the expected outcome here, not a shortfall.

## 4. Twenty public sites, 150 pages each

A stress test of the crawler rather than a fix run: 3,000 pages, 17,983 link checks, no crashes, and four crawler bugs found and fixed before release. The per-site table, what stood out, and what the crawler got wrong first are in [`20-sites.md`](20-sites.md); three untouched reports are in [`20-sites/`](20-sites/).

## What counts as proof

A run only goes in this folder when the finding was confirmed by hand, the fix is in the site's own conventions, and (for Fix mode) the re-check shows the finding gone with nothing new. A report is evidence that the crawler works; a merged pull request is evidence that the tool does what it says.
