# Proof: the December 2026 feedback changes

Everything people asked for after launch is listed on [You asked, we built](https://nate-dawg-519.github.io/shipseo/requests/). This page is the evidence that the second round works: findings grouped by cause, the new `robots.noindex-conflict` check, and ranking by Search Console traffic.

Three layers: automated tests, a local before and after run, and runs against real live sites.

## 1. Automated tests

[`tests/feedback.test.ts`](../../../tests/feedback.test.ts), run on Node 22, 24 and 26 on every change:

- `robots.noindex-conflict` fires when the meta tag says `index, follow` and the X-Robots-Tag header says `noindex` (high when the sitemap lists the page, medium when it does not), and when a googlebot meta tag overrides an `all` robots tag.
- It stays quiet when the signals agree, when only one source says anything, and when the other source says something unrelated (`noarchive`).
- It flags `Noindex:` lines in robots.txt.
- Noindex now also comes from the googlebot meta tag and from `X-Robots-Tag: none`.
- Every check lands in one of the four cause groups, and checks added later fall back by prefix.
- The report opens with **By cause**, blockers first, before *Ship today*.
- Impact: clicks and impressions are summed over the pages a check touches; a robots.txt finding gets the whole site's traffic; equally serious checks on busier pages come first.

## 2. Local before and after

A small plumbing-business site served on this machine, with one problem planted in each group and a Search Console export alongside. Reproduce it with:

```sh
npx tsx scripts/proof-feedback.ts
```

What was planted, and what the fix was:

| Problem | Group | Fix |
|---|---|---|
| `/services/` has `<meta name="robots" content="index, follow">` but the host adds `X-Robots-Tag: noindex` (left over from staging) | Stops indexing | Remove the header |
| robots.txt has `Noindex: /quote/` | Stops indexing | Remove the line |
| `/about/` links to `/old-prices/`, which is gone | Stops indexing | Link to `/services/` |
| Sitemap lastmod `2026-12-01T09:00:00`, a time with no time zone | Mixed signals | `2026-12-01T09:00:00+00:00` |
| `/contact/` has no meta description | How you show up | Add one |
| Home page image has no width and height | Housekeeping | Add them |

Results ([before](local/before-report.md), [after](local/after-report.md), [to-do list](local/before-fixes.md), [diff](local/diff.json)):

- Before: 13 findings. The report's By cause section put the three indexing blockers first, and the new check caught both the header conflict and the robots.txt line.
- After: **7 of 8 planted problems fixed.** The eighth, `http.not-200` on `/old-prices/`, is listed as *not re-checked*: once nothing links to the page, the after-crawl never fetches it, so ShipSEO does not claim it.
- One new finding, and it is the right one: `schema.page-missing` on `/services/`. While the page was noindexed, ShipSEO skipped it; once it became indexable, the page-level checks applied to it for the first time.
- 5 findings left untouched on purpose (no llms.txt, no Organization schema, no structured data on two pages, a low click-through hint from Search Console), to show the after report still reports what was not fixed.

The before report also shows the impact column at work: `links.broken-internal` touches `/about/` (22 clicks, 1,300 impressions), `sitemap.lastmod-format` is site-wide (the whole site's 496 clicks), and the wrongly noindexed `/services/` has no Search Console traffic at all, which is exactly why severity stays ahead of traffic in the ordering.

## 3. Live sites

Run from a Mac with the same build, because the cloud machine that builds ShipSEO cannot reach live sites. Results are added below with the date.
