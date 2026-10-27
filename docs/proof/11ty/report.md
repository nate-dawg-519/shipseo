# ShipSEO report: https://www.11ty.dev

Crawled 120 pages (119 indexable) in 40.2s on 2026-10-27 23:55 UTC. **Partial crawl:** crawl stopped at --max 120 with 89 queued URLs left; sampled 120 of 227 sitemap URLs.

**354 findings.** 253 can be fixed safely today, 101 need a decision.

## Site

- Platform: Eleventy (generator: Eleventy (Build Awesome) v4.0.0)
- Sections crawled: /docs/ 78, /blog/ 34, /(top level) 4, /imports/ 2, / 1
- Sitemap: 227 URLs, no lastmod; 119 of 119 crawled indexable pages are listed
- robots.txt: 1 groups, 1 Sitemap line
- AI crawlers: allowed in robots.txt, allowed at the edge; llms.txt missing
- Origin variants (http, www): 1 of 3 need a redirect fix
- Internal link targets checked: 1000 of 1000
- Hosts contacted: 11ty.dev; 3 off-site requests refused

Deeper checks (real Core Web Vitals, rankings, AI search citations) are available with your own keys: run `shipseo connect`.

## Ship today

Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `links.broken-internal` | high | site-wide (117 of 119 pages) | Where `suggest` is set, repoint the link to that URL (tracking suffix or wrong path prefix). Otherwise update to the live URL or remove the link, keep the anchor text, and log the removal where the editor will see it so the cause is addressed. |
| `title.missing` | high | 2 pages | Add a <title> of 40 to 60 characters: primary query + benefit + brand. Start from the H1. |
| `canonical.missing` | medium | site-wide (119 of 119 pages) | Add <link rel="canonical" href="https://www.11ty.dev/"> (absolute, self-referencing). |
| `h1.missing` | medium | 3 pages | Add one <h1> that states the page topic. Usually the visible page heading should become the h1. |
| `html.viewport-missing` | medium | 2 pages | Add <meta name="viewport" content="width=device-width, initial-scale=1"> to <head>. |
| `meta.description.missing` | medium | 2 pages | Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords. |
| `html.lang-missing` | low | 2 pages | Add lang to the <html> element, e.g. <html lang="en-GB">. |
| `og.missing` | low | 2 pages | Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL). |
| `ai.llms-txt-missing` | low | 1 page | Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap. |
| `links.redirected-internal` | low | 1 page | Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links. |
| `schema.home-missing-org` | low | 1 page | Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links. |
| `sitemap.no-lastmod` | low | 1 page | Emit <lastmod> (ISO 8601 date) from the page's real modification date. Google uses it to prioritise recrawls when it is accurate; leave it out rather than fake it. |

## Needs a decision

Changes an existing value or a policy. The recipe is the recommendation; the owner decides.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `http.not-200` | critical | 1 page | Either restore the page or remove it from the sitemap. If it moved, add a 301 to the new URL and update the sitemap. |
| `title.duplicate` | high | 2 pages | Give each page a title that names what is unique about it. If the pages are true duplicates, canonicalise or redirect instead. |
| `http.origin-redirect` | high | 1 page | Redirect http://11ty.dev/ straight to https://www.11ty.dev/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly. |
| `html.thin-server-html` | medium | 2 pages | Render the main content on the server (SSR or static export) so crawlers and AI agents see it without running JavaScript. |
| `meta.description.duplicate` | medium | 2 pages | Write a description specific to this page's content. |

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `meta.description.length` | low | 90 pages | Expand to 120 to 155 characters with a concrete benefit. |
| `title.length` | low | 2 pages | Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news. |
| `h1.multiple` | low | 1 page | Keep one <h1> for the page topic, demote the rest to <h2>. |

## Passed

24 of 44 checks found nothing:

- No redirect chains
- Internal links use one scheme and host
- No generic titles
- Canonicals are absolute
- No canonical loops or conflicts
- No noindex pages in the sitemap
- No robots-blocked pages in the sitemap
- robots.txt declares the sitemap
- Declared sitemaps exist
- Sitemap present
- Sitemap is valid XML
- Every indexable page is in the sitemap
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
| critical | 1 |
| high | 122 |
| medium | 129 |
| low | 102 |

## Details

### `http.not-200` (critical, 1, 1 page)

**Fix:** Either restore the page or remove it from the sitemap. If it moved, add a 301 to the new URL and update the sitemap.

**Verify:** Re-crawl: URL returns 200, or is absent from the sitemap and no internal link points to it

- `/docs/sites/`: Returns no response (refused: host not allowed) and is in the sitemap

### `links.broken-internal` (high, 117, site-wide (117 of 119 pages))

**Fix:** Where `suggest` is set, repoint the link to that URL (tracking suffix or wrong path prefix). Otherwise update to the live URL or remove the link, keep the anchor text, and log the removal where the editor will see it so the cause is addressed.

**Verify:** Re-crawl: every internal link on the page returns 200 (or a single 301 to a 200)

By target (3 distinct URLs explain 117 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `/speedlify/` | no response |  |  | 117 |
| `/survey/2025/` | no response |  |  | 1 |
| `/docs/plugins/community/docs/plugins/image/` | 404 | wrong-path | `/docs/plugins/image/` | 1 |

- `/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/authors/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/11ties/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/11ty-conf-final-week/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/2million/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/build-awesome/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/canary-eleventy-v3/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/certification/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/collaborative-editing/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/community-survey-2025/`: 2 internal links return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/community-survey-results/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/dependency-watch/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/discord/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/eight-million/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/eleventy-oss/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/eleventy-v1-beta/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/eleventy-v2-beta/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/eleventy-v3/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/github-issues/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/james-williamson/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/jamstack-survey/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/new-mascot-from-geri-coady/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/newstack/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- `/blog/product-hunt/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0)
- and 92 more (run with --full)

### `title.duplicate` (high, 2, 2 pages)

**Fix:** Give each page a title that names what is unique about it. If the pages are true duplicates, canonicalise or redirect instead.

**Verify:** Re-crawl: no other indexable page carries the same title

- `/docs/local-installation/`: Title "Eleventy Documentation — Eleventy" is shared by 2 indexable pages
- `/docs/supporters/`: Title "Eleventy Documentation — Eleventy" is shared by 2 indexable pages

### `title.missing` (high, 2, 2 pages)

**Fix:** Add a <title> of 40 to 60 characters: primary query + benefit + brand. Start from the H1.

**Verify:** Re-crawl: <title> present, 10 to 70 characters, unique across indexable pages

- `/imports/facepile.html`: No <title> element in server HTML
- `/imports/supporters.html`: No <title> element in server HTML

### `http.origin-redirect` (high, 1, 1 page)

**Fix:** Redirect http://11ty.dev/ straight to https://www.11ty.dev/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly.

**Verify:** Re-crawl: each origin variant reaches the canonical origin in at most one hop

- `http://11ty.dev/`: http://11ty.dev/ does not respond (timeout after 15000ms)

### `canonical.missing` (medium, 119, site-wide (119 of 119 pages))

**Fix:** Add <link rel="canonical" href="https://www.11ty.dev/"> (absolute, self-referencing).

**Verify:** Re-crawl: canonical present and absolute

- `/`: No rel=canonical link
- `/authors/`: No rel=canonical link
- `/blog/`: No rel=canonical link
- `/blog/11ties/`: No rel=canonical link
- `/blog/11ty-conf-final-week/`: No rel=canonical link
- `/blog/2million/`: No rel=canonical link
- `/blog/build-awesome/`: No rel=canonical link
- `/blog/canary-eleventy-v3/`: No rel=canonical link
- `/blog/certification/`: No rel=canonical link
- `/blog/collaborative-editing/`: No rel=canonical link
- `/blog/community-survey-2025/`: No rel=canonical link
- `/blog/community-survey-results/`: No rel=canonical link
- `/blog/dependency-watch/`: No rel=canonical link
- `/blog/discord/`: No rel=canonical link
- `/blog/eight-million/`: No rel=canonical link
- `/blog/eleventy-oss/`: No rel=canonical link
- `/blog/eleventy-v1-beta/`: No rel=canonical link
- `/blog/eleventy-v2-beta/`: No rel=canonical link
- `/blog/eleventy-v3/`: No rel=canonical link
- `/blog/github-issues/`: No rel=canonical link
- `/blog/james-williamson/`: No rel=canonical link
- `/blog/jamstack-survey/`: No rel=canonical link
- `/blog/new-mascot-from-geri-coady/`: No rel=canonical link
- `/blog/newstack/`: No rel=canonical link
- `/blog/product-hunt/`: No rel=canonical link
- and 94 more (run with --full)

### `h1.missing` (medium, 3, 3 pages)

**Fix:** Add one <h1> that states the page topic. Usually the visible page heading should become the h1.

**Verify:** Re-crawl: exactly one <h1>

- `/docs/local-installation/`: No <h1> in server HTML
- `/imports/facepile.html`: No <h1> in server HTML
- `/imports/supporters.html`: No <h1> in server HTML

### `html.thin-server-html` (medium, 2, 2 pages)

**Fix:** Render the main content on the server (SSR or static export) so crawlers and AI agents see it without running JavaScript.

**Verify:** Re-crawl: at least 100 words in server HTML, or page is noindexed

- `/imports/supporters.html`: Only 0 words in 134 KB of server HTML: the content is probably rendered in the browser
- `/imports/facepile.html`: Only 63 words of text in server HTML

### `html.viewport-missing` (medium, 2, 2 pages)

**Fix:** Add <meta name="viewport" content="width=device-width, initial-scale=1"> to <head>.

**Verify:** Re-crawl: viewport meta present

- `/imports/facepile.html`: No viewport meta tag, page will fail mobile-friendly checks
- `/imports/supporters.html`: No viewport meta tag, page will fail mobile-friendly checks

### `meta.description.duplicate` (medium, 2, 2 pages)

**Fix:** Write a description specific to this page's content.

**Verify:** Re-crawl: no other indexable page carries the same description

- `/docs/local-installation/`: Meta description is shared by 2 indexable pages
- `/docs/supporters/`: Meta description is shared by 2 indexable pages

### `meta.description.missing` (medium, 2, 2 pages)

**Fix:** Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords.

**Verify:** Re-crawl: meta description present, 50 to 160 characters, unique across indexable pages

- `/imports/facepile.html`: No meta description
- `/imports/supporters.html`: No meta description

### `meta.description.length` (low, 90, 90 pages)

**Fix:** Expand to 120 to 155 characters with a concrete benefit.

**Verify:** Re-crawl: description is 50 to 160 characters

- `/`: Meta description is 43 characters
- `/authors/`: Meta description is 18 characters
- `/blog/`: Meta description is 15 characters
- `/blog/11ty-conf-final-week/`: Meta description is 40 characters
- `/blog/2million/`: Meta description is 37 characters
- `/blog/build-awesome/`: Meta description is 40 characters
- `/blog/community-survey-2025/`: Meta description is 47 characters
- `/blog/discord/`: Meta description is 35 characters
- `/blog/eight-million/`: Meta description is 39 characters
- `/blog/eleventy-v3/`: Meta description is 44 characters
- `/blog/new-mascot-from-geri-coady/`: Meta description is 48 characters
- `/blog/product-hunt/`: Meta description is 39 characters
- `/blog/register-for-11ty-conf/`: Meta description is 48 characters
- `/blog/seven-million/`: Meta description is 39 characters
- `/blog/six-million/`: Meta description is 37 characters
- `/blog/stickers/`: Meta description is 44 characters
- `/blog/three-million/`: Meta description is 39 characters
- `/blog/three-point-oh-beta-one/`: Meta description is 47 characters
- `/docs/`: Meta description is 26 characters
- `/docs/advanced-order/`: Meta description is 30 characters
- `/docs/api-services/`: Meta description is 23 characters
- `/docs/cjs-esm/`: Meta description is 36 characters
- `/docs/code-of-conduct/`: Meta description is 26 characters
- `/docs/collections/`: Meta description is 22 characters
- `/docs/community/`: Meta description is 32 characters
- and 65 more (run with --full)

### `html.lang-missing` (low, 2, 2 pages)

**Fix:** Add lang to the <html> element, e.g. <html lang="en-GB">.

**Verify:** Re-crawl: <html lang> present

- `/imports/facepile.html`: <html> has no lang attribute
- `/imports/supporters.html`: <html> has no lang attribute

### `og.missing` (low, 2, 2 pages)

**Fix:** Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL).

**Verify:** Re-crawl: og:title, og:description and og:image all present

- `/imports/facepile.html`: Missing og:title, og:description, og:image
- `/imports/supporters.html`: Missing og:title, og:description, og:image

### `title.length` (low, 2, 2 pages)

**Fix:** Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news.

**Verify:** Re-crawl: title is 10 to 70 characters

- `/blog/eleventy-oss/`: Title is 79 characters: "Full Time Open Source Development for Eleventy, sponsored by Netlify — Eleventy"
- `/docs/quicktips/create-multiple-computed-data-elements/`: Title is 91 characters: "Quick Tip: Transform Global Data using an `eleventyComputed.js` Global Data File — Eleventy"

### `ai.llms-txt-missing` (low, 1, 1 page)

**Fix:** Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap.

**Verify:** Re-crawl: /llms.txt returns 200, starts with an H1 and links at least one page

- `/llms.txt`: No /llms.txt (404)

### `h1.multiple` (low, 1, 1 page)

**Fix:** Keep one <h1> for the page topic, demote the rest to <h2>.

**Verify:** Re-crawl: exactly one <h1>

- `/blog/collaborative-editing/`: 3 <h1> elements: "Collaborative Editing as Progressive Enhancement", "Hello, World", "Hello, Moon"

### `links.redirected-internal` (low, 1, 1 page)

**Fix:** Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links.

**Verify:** Re-crawl: internal links on the page resolve with no redirect

By target (1 distinct URLs explain 1 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `/docs/memoize` | 301 | redirect | `/docs/filters/` | 1 |

- `/docs/filters/slugify/`: 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/memoize -> https://www.11ty.dev/docs/filters/

### `schema.home-missing-org` (low, 1, 1 page)

**Fix:** Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links.

**Verify:** Re-crawl: home page JSON-LD includes Organization or WebSite

- `/`: Home page has no Organization or WebSite structured data

### `sitemap.no-lastmod` (low, 1, 1 page)

**Fix:** Emit <lastmod> (ISO 8601 date) from the page's real modification date. Google uses it to prioritise recrawls when it is accurate; leave it out rather than fake it.

**Verify:** Re-crawl: sitemap entries carry <lastmod>

- `/sitemap.xml`: Sitemap lists 227 URLs with no <lastmod> on any of them
