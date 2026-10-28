# ShipSEO report: https://tailwindcss.com

Crawled 150 pages (150 indexable) in 74.0s on 2026-10-28 01:31 UTC. **Partial crawl:** crawl stopped at --max 150 with 57 queued URLs left.

**373 findings.** 352 can be fixed safely today, 21 need a decision.

## Site

- Platform: Next.js
- Sections crawled: /docs/ 144, /(top level) 4, / 1, /plus/ 1
- Sitemap: not found
- robots.txt: not found
- AI crawlers: no robots.txt, allowed at the edge; llms.txt missing
- Origin variants (http, www): 1 of 3 need a redirect fix
- Internal link targets checked: 306 of 306
- Hosts contacted: tailwindcss.com; nothing off-site

Deeper checks (real Core Web Vitals, rankings, AI search citations) are available with your own keys: run `shipseo connect`.

## Ship today

Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `sitemap.missing` | high | 1 page | Generate an XML sitemap listing every indexable 200 URL with its canonical form, serve it at /sitemap.xml and reference it from robots.txt. |
| `canonical.missing` | medium | template: /docs/ (143 of 144 pages) | Add <link rel="canonical" href="https://tailwindcss.com/"> (absolute, self-referencing). |
| `links.redirected-internal` | low | template: /docs/ (143 of 144 pages) | Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links. |
| `images.dimensions-missing` | low | 29 pages | Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS). |
| `images.alt-missing` | low | 22 pages | Add alt text describing the image content. Use alt="" only for purely decorative images. |
| `ai.llms-txt-missing` | low | 1 page | Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap. |
| `schema.home-missing-org` | low | 1 page | Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links. |

## Needs a decision

Changes an existing value or a policy. The recipe is the recommendation; the owner decides.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `meta.description.duplicate` | medium | 2 pages | Write a description specific to this page's content. |

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `meta.description.length` | low | 16 pages | Expand to 120 to 155 characters with a concrete benefit. |
| `html.thin-server-html` | low | 1 page | Fine for a utility or reference page. If it is meant to rank, add substance; if not, consider noindex. |
| `http.origin-redirect` | low | 1 page | Redirect http://www.tailwindcss.com/ straight to https://tailwindcss.com/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly. |
| `title.length` | low | 1 page | Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news. |

## Passed

32 of 44 checks found nothing:

- Every sitemap and linked URL returns 200
- No redirect chains
- Internal links use one scheme and host
- Every indexable page has a title
- Titles are unique
- No generic titles
- Every indexable page has a meta description
- Every page has an h1
- One h1 per page
- Canonicals are absolute
- No canonical loops or conflicts
- No noindex pages in the sitemap
- No robots-blocked pages in the sitemap
- robots.txt declares the sitemap
- Declared sitemaps exist
- Sitemap is valid XML
- Sitemap carries lastmod
- Every indexable page is in the sitemap
- No broken internal links
- All JSON-LD parses
- All JSON-LD has @context
- Open Graph tags present
- og:image URLs resolve
- html lang set
- Viewport meta present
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
| high | 1 |
| medium | 151 |
| low | 221 |

## Details

### `sitemap.missing` (high, 1, 1 page)

**Fix:** Generate an XML sitemap listing every indexable 200 URL with its canonical form, serve it at /sitemap.xml and reference it from robots.txt.

**Verify:** Re-crawl: sitemap found, valid XML, lists the crawled pages

- `/sitemap.xml`: No sitemap found. Tried: https://tailwindcss.com/sitemap.xml, https://tailwindcss.com/sitemap_index.xml

### `canonical.missing` (medium, 149, template: /docs/ (143 of 144 pages))

**Fix:** Add <link rel="canonical" href="https://tailwindcss.com/"> (absolute, self-referencing).

**Verify:** Re-crawl: canonical present and absolute

- `/`: No rel=canonical link
- `/blog`: No rel=canonical link
- `/brand`: No rel=canonical link
- `/docs/adding-custom-styles`: No rel=canonical link
- `/docs/align-content`: No rel=canonical link
- `/docs/align-items`: No rel=canonical link
- `/docs/align-self`: No rel=canonical link
- `/docs/aspect-ratio`: No rel=canonical link
- `/docs/background-attachment`: No rel=canonical link
- `/docs/background-blend-mode`: No rel=canonical link
- `/docs/background-clip`: No rel=canonical link
- `/docs/background-color`: No rel=canonical link
- `/docs/background-image`: No rel=canonical link
- `/docs/background-origin`: No rel=canonical link
- `/docs/background-position`: No rel=canonical link
- `/docs/background-repeat`: No rel=canonical link
- `/docs/background-size`: No rel=canonical link
- `/docs/block-size`: No rel=canonical link
- `/docs/border-color`: No rel=canonical link
- `/docs/border-radius`: No rel=canonical link
- `/docs/border-style`: No rel=canonical link
- `/docs/border-width`: No rel=canonical link
- `/docs/box-decoration-break`: No rel=canonical link
- `/docs/box-shadow`: No rel=canonical link
- `/docs/box-sizing`: No rel=canonical link
- and 124 more (run with --full)

### `meta.description.duplicate` (medium, 2, 2 pages)

**Fix:** Write a description specific to this page's content.

**Verify:** Re-crawl: no other indexable page carries the same description

- `/docs/clear`: Meta description is shared by 2 indexable pages
- `/docs/float`: Meta description is shared by 2 indexable pages

### `links.redirected-internal` (low, 149, template: /docs/ (143 of 144 pages))

**Fix:** Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links.

**Verify:** Re-crawl: internal links on the page resolve with no redirect

By target (6 distinct URLs explain 149 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `/docs` | 301 | redirect | `/docs/installation/using-vite` | 148 |
| `/plus?ref=top` | 301 | redirect | `/plus/login` | 148 |
| `/docs/installation` | 301 | redirect | `/docs/installation/using-vite` | 145 |
| `/docs/text-color` | 301 | redirect | `/docs/color` | 2 |
| `/plus/templates/compass` | 301 | redirect | `/plus/login` | 1 |
| `/plus` | 301 | redirect | `/plus/login` | 1 |

- `/`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/blog`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/brand`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/adding-custom-styles`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/align-content`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/align-items`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/align-self`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/aspect-ratio`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/background-attachment`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/background-blend-mode`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/background-clip`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/background-color`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/background-image`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/background-origin`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/background-position`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/background-repeat`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/background-size`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/block-size`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/border-color`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/border-radius`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/border-style`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/border-width`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/box-decoration-break`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/box-shadow`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- `/docs/box-sizing`: 3 internal links go through a redirect, e.g. https://tailwindcss.com/docs -> https://tailwindcss.com/docs/installation/using-vite
- and 124 more (run with --full)

### `images.dimensions-missing` (low, 29, 29 pages)

**Fix:** Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS).

**Verify:** Re-crawl: every <img> has width and height or an aspect-ratio

- `/`: 24 of 40 images have no width and height, e.g. /_next/static/media/responsive-1.10chodfonif1e.png
- `/docs/align-items`: 2 of 3 images have no width and height, e.g. /_next/static/media/spencer-sharp.0veagit9r1~z_.jpg
- `/docs/align-self`: 2 of 3 images have no width and height, e.g. /_next/static/media/spencer-sharp.0veagit9r1~z_.jpg
- `/docs/aspect-ratio`: 1 of 2 images have no width and height, e.g. https://images.unsplash.com/photo-1590523277543-a94d2e4eb00b?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=1200&q=80
- `/docs/background-position`: 9 of 10 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/clear`: 10 of 11 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/columns`: 31 of 32 images have no width and height, e.g. https://images.unsplash.com/photo-1454496522488-7a8e488e8606?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=2952&q=80
- `/docs/display`: 2 of 3 images have no width and height, e.g. https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=facearea&facepad=4&w=256&h=256&q=80
- `/docs/filter`: 3 of 4 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-blur`: 4 of 5 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-brightness`: 4 of 5 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-contrast`: 4 of 5 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-grayscale`: 4 of 5 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-hue-rotate`: 7 of 8 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-invert`: 3 of 4 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-saturate`: 4 of 5 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-sepia`: 3 of 4 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/float`: 5 of 6 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/hover-focus-and-other-states`: 17 of 18 images have no width and height, e.g. https://images.unsplash.com/photo-1550525811-e5869dd03032?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80
- `/docs/line-clamp`: 1 of 2 images have no width and height, e.g. https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80
- `/docs/mask-image`: 2 of 3 images have no width and height, e.g. /_next/static/media/keyboard-light.0q9x0pqkyj1_x.png
- `/docs/max-inline-size`: 1 of 2 images have no width and height, e.g. https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=facearea&facepad=4&w=256&h=256&q=80
- `/docs/max-width`: 1 of 2 images have no width and height, e.g. https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=facearea&facepad=4&w=256&h=256&q=80
- `/docs/object-fit`: 5 of 6 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/object-position`: 9 of 10 images have no width and height, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- and 4 more (run with --full)

### `images.alt-missing` (low, 22, 22 pages)

**Fix:** Add alt text describing the image content. Use alt="" only for purely decorative images.

**Verify:** Re-crawl: every <img> has an alt attribute

- `/`: 2 of 40 images have no alt attribute, e.g. /_next/static/media/dark-mode.light.0tx34lu8jwt_1.png
- `/docs/aspect-ratio`: 1 of 2 images have no alt attribute, e.g. https://images.unsplash.com/photo-1590523277543-a94d2e4eb00b?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=1200&q=80
- `/docs/background-position`: 9 of 10 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/clear`: 10 of 11 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/columns`: 31 of 32 images have no alt attribute, e.g. https://images.unsplash.com/photo-1454496522488-7a8e488e8606?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=2952&q=80
- `/docs/display`: 1 of 3 images have no alt attribute, e.g. https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=facearea&facepad=4&w=256&h=256&q=80
- `/docs/filter`: 3 of 4 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-blur`: 4 of 5 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-brightness`: 4 of 5 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-contrast`: 4 of 5 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-grayscale`: 4 of 5 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-hue-rotate`: 7 of 8 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-invert`: 3 of 4 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-saturate`: 4 of 5 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/filter-sepia`: 3 of 4 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/float`: 5 of 6 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/max-inline-size`: 1 of 2 images have no alt attribute, e.g. https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=facearea&facepad=4&w=256&h=256&q=80
- `/docs/max-width`: 1 of 2 images have no alt attribute, e.g. https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=facearea&facepad=4&w=256&h=256&q=80
- `/docs/object-fit`: 5 of 6 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/object-position`: 9 of 10 images have no alt attribute, e.g. https://images.unsplash.com/photo-1554629947-334ff61d85dc?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&h=1000&q=90
- `/docs/overflow`: 26 of 27 images have no alt attribute, e.g. https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=facearea&facepad=4&w=256&h=256&q=80
- `/docs/position`: 18 of 19 images have no alt attribute, e.g. https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=facearea&facepad=4&w=256&h=256&q=80

### `meta.description.length` (low, 16, 16 pages)

**Fix:** Expand to 120 to 155 characters with a concrete benefit.

**Verify:** Re-crawl: description is 50 to 160 characters

- `/brand`: Meta description is 47 characters
- `/docs/dark-mode`: Meta description is 47 characters
- `/docs/filter`: Meta description is 45 characters
- `/docs/flex-grow`: Meta description is 46 characters
- `/docs/flex-shrink`: Meta description is 48 characters
- `/docs/flex-wrap`: Meta description is 46 characters
- `/docs/font-stretch`: Meta description is 49 characters
- `/docs/font-style`: Meta description is 44 characters
- `/docs/font-variant-numeric`: Meta description is 49 characters
- `/docs/height`: Meta description is 47 characters
- `/docs/margin`: Meta description is 46 characters
- `/docs/mask-mode`: Meta description is 49 characters
- `/docs/padding`: Meta description is 47 characters
- `/docs/text-align`: Meta description is 48 characters
- `/docs/text-decoration-line`: Meta description is 49 characters
- `/docs/width`: Meta description is 46 characters

### `ai.llms-txt-missing` (low, 1, 1 page)

**Fix:** Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap.

**Verify:** Re-crawl: /llms.txt returns 200, starts with an H1 and links at least one page

- `/llms.txt`: No /llms.txt (404)

### `html.thin-server-html` (low, 1, 1 page)

**Fix:** Fine for a utility or reference page. If it is meant to rank, add substance; if not, consider noindex.

**Verify:** Re-crawl: at least 100 words in server HTML, or page is noindexed

- `/plus/login`: Only 11 words of text in server HTML

### `http.origin-redirect` (low, 1, 1 page)

**Fix:** Redirect http://www.tailwindcss.com/ straight to https://tailwindcss.com/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly.

**Verify:** Re-crawl: each origin variant reaches the canonical origin in at most one hop

- `http://www.tailwindcss.com/`: http://www.tailwindcss.com/ takes 2 hops to reach https://tailwindcss.com/

### `schema.home-missing-org` (low, 1, 1 page)

**Fix:** Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links.

**Verify:** Re-crawl: home page JSON-LD includes Organization or WebSite

- `/`: Home page has no Organization or WebSite structured data

### `title.length` (low, 1, 1 page)

**Fix:** Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news.

**Verify:** Re-crawl: title is 10 to 70 characters

- `/`: Title is 76 characters: "Tailwind CSS - Rapidly build modern websites without ever leaving your HTML."
