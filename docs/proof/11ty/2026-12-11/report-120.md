# ShipSEO report: https://www.11ty.dev

Crawled 120 pages (120 indexable) in 21.1s on 2026-12-11 00:37 UTC. **Partial crawl:** crawl stopped at --max 120 with 90 queued URLs left; sampled 120 of 229 sitemap URLs.

**247 findings.** 138 can be fixed safely today, 109 need a decision.

## Site

- Platform: Eleventy (generator: Eleventy (Build Awesome) v4.0.0)
- Sections crawled: /docs/ 78, /blog/ 35, /(top level) 4, /imports/ 2, / 1
- Sitemap: 229 URLs, no lastmod; 120 of 120 crawled indexable pages are listed
- robots.txt: 1 groups, 1 Sitemap line
- AI crawlers: allowed in robots.txt, allowed at the edge; llms.txt missing
- Origin variants (http, www): 1 of 3 need a redirect fix
- Internal link targets checked: 1000 of 1000
- Hosts contacted: 11ty.dev; 1 redirect left the site and was not followed

Deeper checks (real Core Web Vitals, rankings, AI search citations) are available with your own keys: run `shipseo connect`.

## Ship today

Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `title.missing` | high | 2 pages | Add a <title> of 40 to 60 characters: primary query + benefit + brand. Start from the H1. |
| `canonical.missing` | medium | site-wide (120 of 120 pages) | Add <link rel="canonical" href="https://www.11ty.dev/"> (absolute, self-referencing). |
| `h1.missing` | medium | 3 pages | Add one <h1> that states the page topic. Usually the visible page heading should become the h1. |
| `html.viewport-missing` | medium | 2 pages | Add <meta name="viewport" content="width=device-width, initial-scale=1"> to <head>. |
| `meta.description.missing` | medium | 2 pages | Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords. |
| `html.lang-missing` | low | 2 pages | Add lang to the <html> element, e.g. <html lang="en-GB">. |
| `links.redirected-internal` | low | 2 pages | Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links. |
| `og.missing` | low | 2 pages | Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL). |
| `ai.llms-txt-missing` | low | 1 page | Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap. |
| `schema.home-missing-org` | low | 1 page | Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links. |
| `sitemap.no-lastmod` | low | 1 page | Emit <lastmod> (ISO 8601 date) from the page's real modification date. Google uses it to prioritise recrawls when it is accurate; leave it out rather than fake it. |

## Needs a decision

Changes an existing value or a policy. The recipe is the recommendation; the owner decides.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `title.duplicate` | high | 5 pages | Give each page a title that names what is unique about it. If the pages are true duplicates, canonicalise or redirect instead. |
| `meta.description.duplicate` | medium | 5 pages | Write a description specific to this page's content. |
| `html.thin-server-html` | medium | 2 pages | Render the main content on the server (SSR or static export) so crawlers and AI agents see it without running JavaScript. |

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `meta.description.length` | low | 92 pages | Expand to 120 to 155 characters with a concrete benefit. |
| `title.length` | low | 4 pages | Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news. |
| `http.origin-redirect` | low | 1 page | Redirect http://11ty.dev/ straight to https://www.11ty.dev/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly. |

## Passed

27 of 44 checks found nothing:

- Every sitemap and linked URL returns 200
- No redirect chains
- Internal links use one scheme and host
- No generic titles
- One h1 per page
- Canonicals are absolute
- No canonical loops or conflicts
- No noindex pages in the sitemap
- No robots-blocked pages in the sitemap
- robots.txt declares the sitemap
- Declared sitemaps exist
- Sitemap present
- Sitemap is valid XML
- Every indexable page is in the sitemap
- No broken internal links
- All JSON-LD parses
- All JSON-LD has @context
- og:image URLs resolve
- Images have alt text
- Images declare width and height
- hreflang codes are valid
- hreflang sets include the page itself
- hreflang links are reciprocal
- hreflang alternates resolve
- AI citation bots allowed in robots.txt
- AI citation bots not blocked at the edge
- llms.txt has an H1 and links

## Counts

| Severity | Findings |
|---|---:|
| critical | 0 |
| high | 7 |
| medium | 133 |
| low | 107 |

## Details

### `title.duplicate` (high, 5, 5 pages)

**Fix:** Give each page a title that names what is unique about it. If the pages are true duplicates, canonicalise or redirect instead.

**Verify:** Re-crawl: no other indexable page carries the same title

- `/docs/accessibility/`: Title "Eleventy Documentation — Eleventy" is shared by 3 indexable pages
- `/docs/i18n/`: Title "Internationalization (i18n) — Eleventy" is shared by 2 indexable pages
- `/docs/local-installation/`: Title "Eleventy Documentation — Eleventy" is shared by 3 indexable pages
- `/docs/plugins/i18n/`: Title "Internationalization (i18n) — Eleventy" is shared by 2 indexable pages
- `/docs/supporters/`: Title "Eleventy Documentation — Eleventy" is shared by 3 indexable pages

### `title.missing` (high, 2, 2 pages)

**Fix:** Add a <title> of 40 to 60 characters: primary query + benefit + brand. Start from the H1.

**Verify:** Re-crawl: <title> present, 10 to 70 characters, unique across indexable pages

- `/imports/facepile.html`: No <title> element in server HTML
- `/imports/supporters.html`: No <title> element in server HTML

### `canonical.missing` (medium, 120, site-wide (120 of 120 pages))

**Fix:** Add <link rel="canonical" href="https://www.11ty.dev/"> (absolute, self-referencing).

**Verify:** Re-crawl: canonical present and absolute

- `/`: No rel=canonical link
- `/authors/`: No rel=canonical link
- `/blog/`: No rel=canonical link
- `/blog/11ties/`: No rel=canonical link
- `/blog/2million/`: No rel=canonical link
- `/blog/awesome-possum/`: No rel=canonical link
- `/blog/bbv8/`: No rel=canonical link
- `/blog/build-awesome-pro/`: No rel=canonical link
- `/blog/certification/`: No rel=canonical link
- `/blog/community-survey-results/`: No rel=canonical link
- `/blog/conference-cfp/`: No rel=canonical link
- `/blog/conference/`: No rel=canonical link
- `/blog/discord/`: No rel=canonical link
- `/blog/eleventy-font-awesome/`: No rel=canonical link
- `/blog/eleventy-oss/`: No rel=canonical link
- `/blog/eleventy-v1-beta/`: No rel=canonical link
- `/blog/eleventy-v2/`: No rel=canonical link
- `/blog/eleventy-v3/`: No rel=canonical link
- `/blog/espbn/`: No rel=canonical link
- `/blog/github-issues/`: No rel=canonical link
- `/blog/james-williamson/`: No rel=canonical link
- `/blog/jamstack-survey-2022/`: No rel=canonical link
- `/blog/jamstack-survey/`: No rel=canonical link
- `/blog/merch/`: No rel=canonical link
- `/blog/new-mascot-from-geri-coady/`: No rel=canonical link
- and 95 more (run with --full)

### `meta.description.duplicate` (medium, 5, 5 pages)

**Fix:** Write a description specific to this page's content.

**Verify:** Re-crawl: no other indexable page carries the same description

- `/docs/accessibility/`: Meta description is shared by 3 indexable pages
- `/docs/i18n/`: Meta description is shared by 2 indexable pages
- `/docs/local-installation/`: Meta description is shared by 3 indexable pages
- `/docs/plugins/i18n/`: Meta description is shared by 2 indexable pages
- `/docs/supporters/`: Meta description is shared by 3 indexable pages

### `h1.missing` (medium, 3, 3 pages)

**Fix:** Add one <h1> that states the page topic. Usually the visible page heading should become the h1.

**Verify:** Re-crawl: exactly one <h1>

- `/docs/local-installation/`: No <h1> in server HTML
- `/imports/facepile.html`: No <h1> in server HTML
- `/imports/supporters.html`: No <h1> in server HTML

### `html.thin-server-html` (medium, 2, 2 pages)

**Fix:** Render the main content on the server (SSR or static export) so crawlers and AI agents see it without running JavaScript.

**Verify:** Re-crawl: at least 100 words in server HTML, or page is noindexed

- `/imports/supporters.html`: Only 0 words in 127 KB of server HTML: the content is probably rendered in the browser
- `/imports/facepile.html`: Only 63 words of text in server HTML

### `html.viewport-missing` (medium, 2, 2 pages)

**Fix:** Add <meta name="viewport" content="width=device-width, initial-scale=1"> to <head>.

**Verify:** Re-crawl: viewport meta present

- `/imports/facepile.html`: No viewport meta tag, page will fail mobile-friendly checks
- `/imports/supporters.html`: No viewport meta tag, page will fail mobile-friendly checks

### `meta.description.missing` (medium, 2, 2 pages)

**Fix:** Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords.

**Verify:** Re-crawl: meta description present, 50 to 160 characters, unique across indexable pages

- `/imports/facepile.html`: No meta description
- `/imports/supporters.html`: No meta description

### `meta.description.length` (low, 92, 92 pages)

**Fix:** Expand to 120 to 155 characters with a concrete benefit.

**Verify:** Re-crawl: description is 50 to 160 characters

- `/`: Meta description is 43 characters
- `/authors/`: Meta description is 18 characters
- `/blog/`: Meta description is 15 characters
- `/blog/2million/`: Meta description is 37 characters
- `/blog/conference/`: Meta description is 44 characters
- `/blog/discord/`: Meta description is 35 characters
- `/blog/eleventy-font-awesome/`: Meta description is 39 characters
- `/blog/eleventy-v2/`: Meta description is 46 characters
- `/blog/eleventy-v3/`: Meta description is 44 characters
- `/blog/jamstack-survey-2022/`: Meta description is 49 characters
- `/blog/new-mascot-from-geri-coady/`: Meta description is 48 characters
- `/blog/product-hunt/`: Meta description is 39 characters
- `/blog/review-2025/`: Meta description is 35 characters
- `/blog/seven-million/`: Meta description is 39 characters
- `/blog/six-million/`: Meta description is 37 characters
- `/blog/stickers/`: Meta description is 44 characters
- `/blog/sustainability-fundraising/`: Meta description is 47 characters
- `/blog/three-million/`: Meta description is 39 characters
- `/docs/`: Meta description is 26 characters
- `/docs/accessibility/`: Meta description is 33 characters
- `/docs/advanced-order/`: Meta description is 30 characters
- `/docs/api-services/`: Meta description is 23 characters
- `/docs/cjs-esm/`: Meta description is 36 characters
- `/docs/code-of-conduct/`: Meta description is 26 characters
- `/docs/collections/`: Meta description is 22 characters
- and 67 more (run with --full)

### `title.length` (low, 4, 4 pages)

**Fix:** Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news.

**Verify:** Re-crawl: title is 10 to 70 characters

- `/blog/bbv8/`: Title is 86 characters: "The `v8` release of Eleventy’s Base Blog starter project using Eleventy 2.0 — Eleventy"
- `/blog/build-awesome-pro/`: Title is 74 characters: "Back Build Awesome Pro and make it easier to build for the web! — Eleventy"
- `/blog/eleventy-oss/`: Title is 79 characters: "Full Time Open Source Development for Eleventy, sponsored by Netlify — Eleventy"
- `/blog/merch/`: Title is 71 characters: "Get your 11ty Conference 2024 Merch Bundle (Limited Edition) — Eleventy"

### `html.lang-missing` (low, 2, 2 pages)

**Fix:** Add lang to the <html> element, e.g. <html lang="en-GB">.

**Verify:** Re-crawl: <html lang> present

- `/imports/facepile.html`: <html> has no lang attribute
- `/imports/supporters.html`: <html> has no lang attribute

### `links.redirected-internal` (low, 2, 2 pages)

**Fix:** Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links.

**Verify:** Re-crawl: internal links on the page resolve with no redirect

By target (2 distinct URLs explain 2 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `/docs/performance/` | 301 | redirect | `/docs/why/` | 1 |
| `/docs/plugins/official/` | 301 | redirect | `/docs/plugins/` | 1 |

- `/blog/eleventy-v2/`: 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/performance/ -> https://www.11ty.dev/docs/why/
- `/docs/create-plugin/`: 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/plugins/official/ -> https://www.11ty.dev/docs/plugins/

### `og.missing` (low, 2, 2 pages)

**Fix:** Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL).

**Verify:** Re-crawl: og:title, og:description and og:image all present

- `/imports/facepile.html`: Missing og:title, og:description, og:image
- `/imports/supporters.html`: Missing og:title, og:description, og:image

### `ai.llms-txt-missing` (low, 1, 1 page)

**Fix:** Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap.

**Verify:** Re-crawl: /llms.txt returns 200, starts with an H1 and links at least one page

- `/llms.txt`: No /llms.txt (404)

### `http.origin-redirect` (low, 1, 1 page)

**Fix:** Redirect http://11ty.dev/ straight to https://www.11ty.dev/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly.

**Verify:** Re-crawl: each origin variant reaches the canonical origin in at most one hop

- `http://11ty.dev/`: http://11ty.dev/ takes 2 hops to reach https://www.11ty.dev/

### `schema.home-missing-org` (low, 1, 1 page)

**Fix:** Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links.

**Verify:** Re-crawl: home page JSON-LD includes Organization or WebSite

- `/`: Home page has no Organization or WebSite structured data

### `sitemap.no-lastmod` (low, 1, 1 page)

**Fix:** Emit <lastmod> (ISO 8601 date) from the page's real modification date. Google uses it to prioritise recrawls when it is accurate; leave it out rather than fake it.

**Verify:** Re-crawl: sitemap entries carry <lastmod>

- `/sitemap.xml`: Sitemap lists 229 URLs with no <lastmod> on any of them
