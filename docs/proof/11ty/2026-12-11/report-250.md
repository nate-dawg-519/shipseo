# ShipSEO report: https://www.11ty.dev

Crawled 250 pages (243 indexable) in 7.0s on 2026-12-11 00:37 UTC. **Partial crawl:** crawl stopped at --max 250 with 17 queued URLs left.

**554 findings.** 299 can be fixed safely today, 255 need a decision.

## Site

- Platform: Eleventy (generator: Eleventy (Build Awesome) v4.0.0)
- Sections crawled: /docs/ 152, /blog/ 66, /authors/ 16, /(top level) 8, /imports/ 4, / 1
- Sitemap: 229 URLs, no lastmod; 228 of 243 crawled indexable pages are listed
- robots.txt: 1 groups, 1 Sitemap line
- AI crawlers: allowed in robots.txt, allowed at the edge; llms.txt missing
- Origin variants (http, www): 1 of 3 need a redirect fix
- Internal link targets checked: 1000 of 1000
- Hosts contacted: 11ty.dev; 3 redirects left the site and were not followed

Deeper checks (real Core Web Vitals, rankings, AI search citations) are available with your own keys: run `shipseo connect`.

## Ship today

Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `title.missing` | high | 4 pages | Add a <title> of 40 to 60 characters: primary query + benefit + brand. Start from the H1. |
| `links.broken-internal` | high | 1 page | Where `suggest` is set, repoint the link to that URL (tracking suffix or wrong path prefix). Otherwise update to the live URL or remove the link, keep the anchor text, and log the removal where the editor will see it so the cause is addressed. |
| `canonical.missing` | medium | site-wide (243 of 247 pages) | Add <link rel="canonical" href="https://www.11ty.dev/"> (absolute, self-referencing). |
| `h1.missing` | medium | 6 pages | Add one <h1> that states the page topic. Usually the visible page heading should become the h1. |
| `html.viewport-missing` | medium | 4 pages | Add <meta name="viewport" content="width=device-width, initial-scale=1"> to <head>. |
| `meta.description.missing` | medium | 4 pages | Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords. |
| `http.mixed-host` | medium | 2 pages | Rewrite internal links to use https://www.11ty.dev (or root-relative paths) so every link resolves without a redirect. |
| `http.redirect-chain` | medium | 1 page | Point the first redirect straight at the final URL: https://www.11ty.dev/docs/memoize -> https://www.11ty.dev/docs/filters/ |
| `sitemap.orphan` | low | template: /authors/ (15 of 16 pages) | Add the URL to the sitemap, or noindex it if it should not rank. |
| `links.redirected-internal` | low | 6 pages | Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links. |
| `html.lang-missing` | low | 4 pages | Add lang to the <html> element, e.g. <html lang="en-GB">. |
| `og.missing` | low | 4 pages | Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL). |
| `ai.llms-txt-missing` | low | 1 page | Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap. |
| `images.alt-missing` | low | 1 page | Add alt text describing the image content. Use alt="" only for purely decorative images. |
| `images.dimensions-missing` | low | 1 page | Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS). |
| `schema.home-missing-org` | low | 1 page | Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links. |
| `sitemap.no-lastmod` | low | 1 page | Emit <lastmod> (ISO 8601 date) from the page's real modification date. Google uses it to prioritise recrawls when it is accurate; leave it out rather than fake it. |

## Needs a decision

Changes an existing value or a policy. The recipe is the recommendation; the owner decides.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `title.duplicate` | high | 25 pages | Give each page a title that names what is unique about it. If the pages are true duplicates, canonicalise or redirect instead. |
| `meta.description.duplicate` | medium | 25 pages | Write a description specific to this page's content. |
| `html.thin-server-html` | medium | 3 pages | Render the main content on the server (SSR or static export) so crawlers and AI agents see it without running JavaScript. |

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `meta.description.length` | low | 193 pages | Expand to 120 to 155 characters with a concrete benefit. |
| `title.length` | low | 7 pages | Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news. |
| `h1.multiple` | low | 1 page | Keep one <h1> for the page topic, demote the rest to <h2>. |
| `http.origin-redirect` | low | 1 page | Redirect http://11ty.dev/ straight to https://www.11ty.dev/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly. |

## Passed

20 of 44 checks found nothing:

- Every sitemap and linked URL returns 200
- No generic titles
- Canonicals are absolute
- No canonical loops or conflicts
- No noindex pages in the sitemap
- No robots-blocked pages in the sitemap
- robots.txt declares the sitemap
- Declared sitemaps exist
- Sitemap present
- Sitemap is valid XML
- All JSON-LD parses
- All JSON-LD has @context
- og:image URLs resolve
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
| high | 30 |
| medium | 286 |
| low | 238 |

## Details

### `title.duplicate` (high, 25, 25 pages)

**Fix:** Give each page a title that names what is unique about it. If the pages are true duplicates, canonicalise or redirect instead.

**Verify:** Re-crawl: no other indexable page carries the same title

- `/authors/ashur/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/binyamin/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/buildawesome-one/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/codefoodpixels/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/daviddarnes/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/gingerchew/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/jdsteinbach/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/kylereddoch/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/madrilene/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/myxotod/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/nathan-bottomley/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/noelforte/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/robole/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/saneef/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/tannerdolby/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/authors/uncenter/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/docs/accessibility/`: Title "Eleventy Documentation — Eleventy" is shared by 4 indexable pages
- `/docs/i18n/`: Title "Internationalization (i18n) — Eleventy" is shared by 2 indexable pages
- `/docs/leaderboards-add/`: Title "Eleventy Documentation — Eleventy" is shared by 4 indexable pages
- `/docs/local-installation/`: Title "Eleventy Documentation — Eleventy" is shared by 4 indexable pages
- `/docs/plugins/i18n/`: Title "Internationalization (i18n) — Eleventy" is shared by 2 indexable pages
- `/docs/supporters/`: Title "Eleventy Documentation — Eleventy" is shared by 4 indexable pages
- `/mascot/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/super-professional-business-network/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages
- `/supporters-for-release-notes/`: Title "Eleventy — Eleventy" is shared by 19 indexable pages

### `title.missing` (high, 4, 4 pages)

**Fix:** Add a <title> of 40 to 60 characters: primary query + benefit + brand. Start from the H1.

**Verify:** Re-crawl: <title> present, 10 to 70 characters, unique across indexable pages

- `/imports/docs-facepile.html`: No <title> element in server HTML
- `/imports/facepile.html`: No <title> element in server HTML
- `/imports/logo-cloud.html`: No <title> element in server HTML
- `/imports/supporters.html`: No <title> element in server HTML

### `links.broken-internal` (high, 1, 1 page)

**Fix:** Where `suggest` is set, repoint the link to that URL (tracking suffix or wrong path prefix). Otherwise update to the live URL or remove the link, keep the anchor text, and log the removal where the editor will see it so the cause is addressed.

**Verify:** Re-crawl: every internal link on the page returns 200 (or a single 301 to a 200)

By target (1 distinct URLs explain 1 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `/docs/plugins/community/docs/plugins/image/` | 404 | wrong-path | `/docs/plugins/image/` | 1 |

- `/docs/plugins/community/`: 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/docs/plugins/community/docs/plugins/image/ (404) (exists at https://www.11ty.dev/docs/plugins/image/); 1 of 1 have an obvious replacement

### `canonical.missing` (medium, 243, site-wide (243 of 247 pages))

**Fix:** Add <link rel="canonical" href="https://www.11ty.dev/"> (absolute, self-referencing).

**Verify:** Re-crawl: canonical present and absolute

- `/`: No rel=canonical link
- `/authors/`: No rel=canonical link
- `/authors/ashur/`: No rel=canonical link
- `/authors/binyamin/`: No rel=canonical link
- `/authors/buildawesome-one/`: No rel=canonical link
- `/authors/codefoodpixels/`: No rel=canonical link
- `/authors/daviddarnes/`: No rel=canonical link
- `/authors/gingerchew/`: No rel=canonical link
- `/authors/jdsteinbach/`: No rel=canonical link
- `/authors/kylereddoch/`: No rel=canonical link
- `/authors/madrilene/`: No rel=canonical link
- `/authors/myxotod/`: No rel=canonical link
- `/authors/nathan-bottomley/`: No rel=canonical link
- `/authors/noelforte/`: No rel=canonical link
- `/authors/robole/`: No rel=canonical link
- `/authors/saneef/`: No rel=canonical link
- `/authors/tannerdolby/`: No rel=canonical link
- `/authors/uncenter/`: No rel=canonical link
- `/blog/`: No rel=canonical link
- `/blog/11ties/`: No rel=canonical link
- `/blog/11ty-conf-final-week/`: No rel=canonical link
- `/blog/2million/`: No rel=canonical link
- `/blog/awesome-possum/`: No rel=canonical link
- `/blog/bbv8/`: No rel=canonical link
- `/blog/build-awesome-pro/`: No rel=canonical link
- and 218 more (run with --full)

### `meta.description.duplicate` (medium, 25, 25 pages)

**Fix:** Write a description specific to this page's content.

**Verify:** Re-crawl: no other indexable page carries the same description

- `/authors/ashur/`: Meta description is shared by 19 indexable pages
- `/authors/binyamin/`: Meta description is shared by 19 indexable pages
- `/authors/buildawesome-one/`: Meta description is shared by 19 indexable pages
- `/authors/codefoodpixels/`: Meta description is shared by 19 indexable pages
- `/authors/daviddarnes/`: Meta description is shared by 19 indexable pages
- `/authors/gingerchew/`: Meta description is shared by 19 indexable pages
- `/authors/jdsteinbach/`: Meta description is shared by 19 indexable pages
- `/authors/kylereddoch/`: Meta description is shared by 19 indexable pages
- `/authors/madrilene/`: Meta description is shared by 19 indexable pages
- `/authors/myxotod/`: Meta description is shared by 19 indexable pages
- `/authors/nathan-bottomley/`: Meta description is shared by 19 indexable pages
- `/authors/noelforte/`: Meta description is shared by 19 indexable pages
- `/authors/robole/`: Meta description is shared by 19 indexable pages
- `/authors/saneef/`: Meta description is shared by 19 indexable pages
- `/authors/tannerdolby/`: Meta description is shared by 19 indexable pages
- `/authors/uncenter/`: Meta description is shared by 19 indexable pages
- `/docs/accessibility/`: Meta description is shared by 4 indexable pages
- `/docs/i18n/`: Meta description is shared by 2 indexable pages
- `/docs/leaderboards-add/`: Meta description is shared by 4 indexable pages
- `/docs/local-installation/`: Meta description is shared by 4 indexable pages
- `/docs/plugins/i18n/`: Meta description is shared by 2 indexable pages
- `/docs/supporters/`: Meta description is shared by 4 indexable pages
- `/mascot/`: Meta description is shared by 19 indexable pages
- `/super-professional-business-network/`: Meta description is shared by 19 indexable pages
- `/supporters-for-release-notes/`: Meta description is shared by 19 indexable pages

### `h1.missing` (medium, 6, 6 pages)

**Fix:** Add one <h1> that states the page topic. Usually the visible page heading should become the h1.

**Verify:** Re-crawl: exactly one <h1>

- `/docs/local-installation/`: No <h1> in server HTML
- `/imports/docs-facepile.html`: No <h1> in server HTML
- `/imports/facepile.html`: No <h1> in server HTML
- `/imports/logo-cloud.html`: No <h1> in server HTML
- `/imports/supporters.html`: No <h1> in server HTML
- `/styleguide/`: No <h1> in server HTML

### `html.viewport-missing` (medium, 4, 4 pages)

**Fix:** Add <meta name="viewport" content="width=device-width, initial-scale=1"> to <head>.

**Verify:** Re-crawl: viewport meta present

- `/imports/docs-facepile.html`: No viewport meta tag, page will fail mobile-friendly checks
- `/imports/facepile.html`: No viewport meta tag, page will fail mobile-friendly checks
- `/imports/logo-cloud.html`: No viewport meta tag, page will fail mobile-friendly checks
- `/imports/supporters.html`: No viewport meta tag, page will fail mobile-friendly checks

### `meta.description.missing` (medium, 4, 4 pages)

**Fix:** Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords.

**Verify:** Re-crawl: meta description present, 50 to 160 characters, unique across indexable pages

- `/imports/docs-facepile.html`: No meta description
- `/imports/facepile.html`: No meta description
- `/imports/logo-cloud.html`: No meta description
- `/imports/supporters.html`: No meta description

### `html.thin-server-html` (medium, 3, 3 pages)

**Fix:** Render the main content on the server (SSR or static export) so crawlers and AI agents see it without running JavaScript.

**Verify:** Re-crawl: at least 100 words in server HTML, or page is noindexed

- `/imports/supporters.html`: Only 0 words in 127 KB of server HTML: the content is probably rendered in the browser
- `/imports/facepile.html`: Only 63 words of text in server HTML
- `/imports/logo-cloud.html`: Only 80 words of text in server HTML

### `http.mixed-host` (medium, 2, 2 pages)

**Fix:** Rewrite internal links to use https://www.11ty.dev (or root-relative paths) so every link resolves without a redirect.

**Verify:** Re-crawl: all internal links on the page share the site's scheme and host

- `/blog/eleventy-one-point-oh/`: Internal links use a different host or scheme from https://www.11ty.dev, e.g. https://11ty.dev/docs/community/
- `/firehose/`: Internal links use a different host or scheme from https://www.11ty.dev, e.g. https://11ty.dev/youtube

### `http.redirect-chain` (medium, 1, 1 page)

**Fix:** Point the first redirect straight at the final URL: https://www.11ty.dev/docs/memoize -> https://www.11ty.dev/docs/filters/

**Verify:** Re-crawl: at most one hop from the requested URL to the final URL

- `/docs/memoize`: 2 hops before reaching https://www.11ty.dev/docs/filters/

### `meta.description.length` (low, 193, 193 pages)

**Fix:** Expand to 120 to 155 characters with a concrete benefit.

**Verify:** Re-crawl: description is 50 to 160 characters

- `/`: Meta description is 43 characters
- `/authors/`: Meta description is 18 characters
- `/authors/ashur/`: Meta description is 19 characters
- `/authors/binyamin/`: Meta description is 19 characters
- `/authors/buildawesome-one/`: Meta description is 19 characters
- `/authors/codefoodpixels/`: Meta description is 19 characters
- `/authors/daviddarnes/`: Meta description is 19 characters
- `/authors/gingerchew/`: Meta description is 19 characters
- `/authors/jdsteinbach/`: Meta description is 19 characters
- `/authors/kylereddoch/`: Meta description is 19 characters
- `/authors/madrilene/`: Meta description is 19 characters
- `/authors/myxotod/`: Meta description is 19 characters
- `/authors/nathan-bottomley/`: Meta description is 19 characters
- `/authors/noelforte/`: Meta description is 19 characters
- `/authors/robole/`: Meta description is 19 characters
- `/authors/saneef/`: Meta description is 19 characters
- `/authors/tannerdolby/`: Meta description is 19 characters
- `/authors/uncenter/`: Meta description is 19 characters
- `/blog/`: Meta description is 15 characters
- `/blog/11ty-conf-final-week/`: Meta description is 40 characters
- `/blog/2million/`: Meta description is 37 characters
- `/blog/build-awesome/`: Meta description is 40 characters
- `/blog/cloudcannon/`: Meta description is 36 characters
- `/blog/community-survey-2025/`: Meta description is 47 characters
- `/blog/community-survey/`: Meta description is 47 characters
- and 168 more (run with --full)

### `sitemap.orphan` (low, 15, template: /authors/ (15 of 16 pages))

**Fix:** Add the URL to the sitemap, or noindex it if it should not rank.

**Verify:** Re-crawl: URL appears in the sitemap

- `/authors/ashur/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/binyamin/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/buildawesome-one/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/codefoodpixels/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/daviddarnes/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/gingerchew/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/jdsteinbach/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/kylereddoch/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/myxotod/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/nathan-bottomley/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/noelforte/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/robole/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/saneef/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/tannerdolby/`: Indexable page reachable by crawl but not listed in the sitemap
- `/authors/uncenter/`: Indexable page reachable by crawl but not listed in the sitemap

### `title.length` (low, 7, 7 pages)

**Fix:** Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news.

**Verify:** Re-crawl: title is 10 to 70 characters

- `/blog/bbv8/`: Title is 86 characters: "The `v8` release of Eleventy’s Base Blog starter project using Eleventy 2.0 — Eleventy"
- `/blog/build-awesome-pro/`: Title is 74 characters: "Back Build Awesome Pro and make it easier to build for the web! — Eleventy"
- `/blog/eleventy-oss/`: Title is 79 characters: "Full Time Open Source Development for Eleventy, sponsored by Netlify — Eleventy"
- `/blog/eleventy-v3-1/`: Title is 73 characters: "Eleventy v3.1.0 is now available — 11% faster and 22% smaller! — Eleventy"
- `/blog/merch/`: Title is 71 characters: "Get your 11ty Conference 2024 Merch Bundle (Limited Edition) — Eleventy"
- `/docs/quicktips/create-multiple-computed-data-elements/`: Title is 91 characters: "Quick Tip: Transform Global Data using an `eleventyComputed.js` Global Data File — Eleventy"
- `/docs/quicktips/eliminate-js/`: Title is 76 characters: "Quick Tip: Fetch GitHub Stargazers Count (and More) at Build Time — Eleventy"

### `links.redirected-internal` (low, 6, 6 pages)

**Fix:** Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links.

**Verify:** Re-crawl: internal links on the page resolve with no redirect

By target (4 distinct URLs explain 6 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `/docs/performance/` | 301 | redirect | `/docs/why/` | 2 |
| `/docs/memoize` | 301 | redirect | `/docs/filters/` | 2 |
| `https://11ty.dev/docs/community/` | 301 | redirect | `/docs/community/` | 1 |
| `/docs/plugins/official/` | 301 | redirect | `/docs/plugins/` | 1 |

- `/blog/eleventy-one-point-oh/`: 1 internal link go through a redirect, e.g. https://11ty.dev/docs/community/ -> https://www.11ty.dev/docs/community/
- `/blog/eleventy-v2-beta/`: 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/performance/ -> https://www.11ty.dev/docs/why/
- `/blog/eleventy-v2/`: 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/performance/ -> https://www.11ty.dev/docs/why/
- `/docs/create-plugin/`: 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/plugins/official/ -> https://www.11ty.dev/docs/plugins/
- `/docs/filters/inputpath-to-url/`: 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/memoize -> https://www.11ty.dev/docs/filters/
- `/docs/filters/slugify/`: 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/memoize -> https://www.11ty.dev/docs/filters/

### `html.lang-missing` (low, 4, 4 pages)

**Fix:** Add lang to the <html> element, e.g. <html lang="en-GB">.

**Verify:** Re-crawl: <html lang> present

- `/imports/docs-facepile.html`: <html> has no lang attribute
- `/imports/facepile.html`: <html> has no lang attribute
- `/imports/logo-cloud.html`: <html> has no lang attribute
- `/imports/supporters.html`: <html> has no lang attribute

### `og.missing` (low, 4, 4 pages)

**Fix:** Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL).

**Verify:** Re-crawl: og:title, og:description and og:image all present

- `/imports/docs-facepile.html`: Missing og:title, og:description, og:image
- `/imports/facepile.html`: Missing og:title, og:description, og:image
- `/imports/logo-cloud.html`: Missing og:title, og:description, og:image
- `/imports/supporters.html`: Missing og:title, og:description, og:image

### `ai.llms-txt-missing` (low, 1, 1 page)

**Fix:** Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap.

**Verify:** Re-crawl: /llms.txt returns 200, starts with an H1 and links at least one page

- `/llms.txt`: No /llms.txt (404)

### `h1.multiple` (low, 1, 1 page)

**Fix:** Keep one <h1> for the page topic, demote the rest to <h2>.

**Verify:** Re-crawl: exactly one <h1>

- `/blog/collaborative-editing/`: 3 <h1> elements: "Collaborative Editing as Progressive Enhancement", "Hello, World", "Hello, Moon"

### `http.origin-redirect` (low, 1, 1 page)

**Fix:** Redirect http://11ty.dev/ straight to https://www.11ty.dev/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly.

**Verify:** Re-crawl: each origin variant reaches the canonical origin in at most one hop

- `http://11ty.dev/`: http://11ty.dev/ takes 2 hops to reach https://www.11ty.dev/

### `images.alt-missing` (low, 1, 1 page)

**Fix:** Add alt text describing the image content. Use alt="" only for purely decorative images.

**Verify:** Re-crawl: every <img> has an alt attribute

- `/authors/saneef/`: 1 of 49 images have no alt attribute, e.g. (no src)

### `images.dimensions-missing` (low, 1, 1 page)

**Fix:** Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS).

**Verify:** Re-crawl: every <img> has width and height or an aspect-ratio

- `/authors/saneef/`: 1 of 49 images have no width and height, e.g. (no src)

### `schema.home-missing-org` (low, 1, 1 page)

**Fix:** Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links.

**Verify:** Re-crawl: home page JSON-LD includes Organization or WebSite

- `/`: Home page has no Organization or WebSite structured data

### `sitemap.no-lastmod` (low, 1, 1 page)

**Fix:** Emit <lastmod> (ISO 8601 date) from the page's real modification date. Google uses it to prioritise recrawls when it is accurate; leave it out rather than fake it.

**Verify:** Re-crawl: sitemap entries carry <lastmod>

- `/sitemap.xml`: Sitemap lists 229 URLs with no <lastmod> on any of them
