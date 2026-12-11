# 11ty.dev canonical fix: before and after (11 December 2026)

**Before** (live site, crawled 11 Dec 2026 00:37 UTC from the owner's Mac, ShipSEO 0.3.0 at 89690fc):
- 120-page sample: `canonical.missing` on 120 of 120 pages.
- 250-page crawl (243 indexable, all 229 sitemap URLs plus 16 author pages): `canonical.missing` on 243 pages.

**Fix:** one line in `src/_includes/layouts/base.njk` (`../canonical.patch`), next to `og:url`, using the same `productionUrl` filter. Applies cleanly to 11ty-website at b1ff53d (7 Dec 2026).

**After** (patched site built locally, every URL from each baseline re-checked):

| Run | `canonical.missing` before | Fixed | Left |
|---|---|---|---|
| 120-page sample | 120 | 118 | 2 |
| 250-page crawl | 243 | 239 | 4 |

The pages left are the `/imports/*.html` fragments (`facepile`, `supporters`, `docs-facepile`, `logo-cloud`). Other pages embed them; they have no `<head>`, so they cannot take a canonical. The site's sitemap lists them as pages, which is the real issue: `"excludeFromSitemap": true` in `src/imports/imports.json` would drop them. Suggested in the PR text, not in the patch.

**Nothing new from the patch.** I built the site twice, with and without the patch, and diffed the output. Both builds produce the same set of files, and the only content change is the added `<link rel="canonical">`, one per page (226 pages). Every self-referencing canonical matches its page URL.

The "new" rows in `diff-*.md` come from building offline in a sandbox with no network, and they appear in the unpatched build too:
- `/blog/feed.xml`, `/docs/quicktips/feed.xml` and the 16 `/authors/*/` pages are generated from data fetched at build time, so they are absent from both offline builds.
- `forms.gle`, speedlify.dev and `11ty.dev/youtube`: off-site redirects that the checker does not follow.

`serve-with-vercel-redirects.mjs` serves `_site` with the site's `vercel.json` redirects and `trailingSlash` applied, which removed the remaining local-server noise from the October run.

Files: `before-*.json` and `report-*.md` (live baselines), `attempted-*.json` (the canonical keys), `after-*.json` and `diff-*.md` (the re-check).
