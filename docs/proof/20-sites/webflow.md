# ShipSEO report: https://webflow.com

Crawled 150 pages (142 indexable) in 117.0s on 2026-10-28 01:38 UTC. **Partial crawl:** crawl stopped at --max 150 with 142 queued URLs left; sampled 150 of 124729 sitemap URLs.

**793 findings.** 619 can be fixed safely today, 174 need a decision.

## Site

- Platform: Webflow (generator: Webflow)
- Sections crawled: /made-in-webflow/ 124, /(top level) 18, /templates/ 2, / 1, /blog/ 1, /integrations/ 1
- Sitemap: 124729 URLs, no lastmod; 141 of 142 crawled indexable pages are listed
- robots.txt: 1 groups, 1 Sitemap line
- AI crawlers: allowed in robots.txt, allowed at the edge; llms.txt present (76 links)
- Origin variants (http, www): 1 of 3 need a redirect fix
- Internal link targets checked: 1000 of 1000
- Hosts contacted: d3e54v103j8qbb.cloudfront.net, webflow.com; 1 off-site request refused

Deeper checks (real Core Web Vitals, rankings, AI search citations) are available with your own keys: run `shipseo connect`.

## Ship today

Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `links.broken-internal` | high | template: /made-in-webflow/ (124 of 124 pages) | Where `suggest` is set, repoint the link to that URL (tracking suffix or wrong path prefix). Otherwise update to the live URL or remove the link, keep the anchor text, and log the removal where the editor will see it so the cause is addressed. |
| `meta.description.missing` | medium | 47 pages | Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords. |
| `http.mixed-host` | medium | 6 pages | Rewrite internal links to use https://webflow.com (or root-relative paths) so every link resolves without a redirect. |
| `h1.missing` | medium | 2 pages | Add one <h1> that states the page topic. Usually the visible page heading should become the h1. |
| `canonical.missing` | medium | 1 page | Add <link rel="canonical" href="https://webflow.com/list/student"> (absolute, self-referencing). |
| `links.redirected-internal` | low | template: /made-in-webflow/ (124 of 124 pages) | Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links. |
| `images.dimensions-missing` | low | template: /made-in-webflow/ (120 of 124 pages) | Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS). |
| `og.missing` | low | template: /made-in-webflow/ (113 of 124 pages) | Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL). |
| `images.alt-missing` | low | 3 pages | Add alt text describing the image content. Use alt="" only for purely decorative images. |
| `sitemap.no-lastmod` | low | 1 page | Emit <lastmod> (ISO 8601 date) from the page's real modification date. Google uses it to prioritise recrawls when it is accurate; leave it out rather than fake it. |
| `sitemap.orphan` | low | 1 page | Add the URL to the sitemap, or noindex it if it should not rank. |

## Needs a decision

Changes an existing value or a policy. The recipe is the recommendation; the owner decides.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `robots.noindex-in-sitemap` | critical | 7 pages | If the page should rank, remove the noindex. If it should not, remove it from the sitemap. Never both. |
| `http.not-200` | critical | 1 page | Either restore the page or remove it from the sitemap. If it moved, add a 301 to the new URL and update the sitemap. |
| `canonical.mismatch` | high | 4 pages | Decide which URL is the real one. Make it self-canonical and 200, and make the other redirect to it or canonical to it (not both directions). Remove non-canonical URLs from the sitemap. |
| `html.thin-server-html` | medium | 110 pages | Render the main content on the server (SSR or static export) so crawlers and AI agents see it without running JavaScript. |

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `meta.description.length` | low | 49 pages | Trim to 155 characters, front-loading the value. |
| `h1.multiple` | low | 1 page | Keep one <h1> for the page topic, demote the rest to <h2>. |
| `http.origin-redirect` | low | 1 page | Redirect http://www.webflow.com/ straight to https://webflow.com/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly. |
| `title.length` | low | 1 page | Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news. |

## Passed

25 of 44 checks found nothing:

- No redirect chains
- Every indexable page has a title
- Titles are unique
- No generic titles
- Descriptions are unique
- Canonicals are absolute
- No robots-blocked pages in the sitemap
- robots.txt declares the sitemap
- Declared sitemaps exist
- Sitemap present
- Sitemap is valid XML
- All JSON-LD parses
- All JSON-LD has @context
- Home page has Organization or WebSite schema
- og:image URLs resolve
- html lang set
- Viewport meta present
- hreflang codes are valid
- hreflang sets include the page itself
- hreflang links are reciprocal
- hreflang alternates resolve
- AI citation bots allowed in robots.txt
- AI citation bots not blocked at the edge
- llms.txt present
- llms.txt has an H1 and links

## Counts

| Severity | Findings |
|---|---:|
| critical | 8 |
| high | 148 |
| medium | 125 |
| low | 512 |

## Details

### `robots.noindex-in-sitemap` (critical, 7, 7 pages)

**Fix:** If the page should rank, remove the noindex. If it should not, remove it from the sitemap. Never both.

**Verify:** Re-crawl: page is either indexable or absent from the sitemap

- `/@boulder-team` (noindex): Listed in the sitemap but carries noindex (noindex, follow)
- `/@collindjohnson` (noindex): Listed in the sitemap but carries noindex (noindex, follow)
- `/@waymakerlabs` (noindex): Listed in the sitemap but carries noindex (noindex, follow)
- `/made-in-webflow/api-requests` (noindex): Listed in the sitemap but carries noindex (noindex, follow)
- `/made-in-webflow/childcare-services` (noindex): Listed in the sitemap but carries noindex (noindex, follow)
- `/made-in-webflow/databricks-native` (noindex): Listed in the sitemap but carries noindex (noindex, follow)
- `/made-in-webflow/health-and-safety` (noindex): Listed in the sitemap but carries noindex (noindex, follow)

### `http.not-200` (critical, 1, 1 page)

**Fix:** Either restore the page or remove it from the sitemap. If it moved, add a 301 to the new URL and update the sitemap.

**Verify:** Re-crawl: URL returns 200, or is absent from the sitemap and no internal link points to it

- `/made-in-webflow/website/thayer-coggin-furniture`: Returns 404 and is in the sitemap

### `links.broken-internal` (high, 144, template: /made-in-webflow/ (124 of 124 pages))

**Fix:** Where `suggest` is set, repoint the link to that URL (tracking suffix or wrong path prefix). Otherwise update to the live URL or remove the link, keep the anchor text, and log the removal where the editor will see it so the cause is addressed.

**Verify:** Re-crawl: every internal link on the page returns 200 (or a single 301 to a 200)

By target (6 distinct URLs explain 144 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `/memberships?utm_source=marketplace` | 404 | deleted |  | 143 |
| `/logic?utm_source=marketplace` | 404 | deleted |  | 143 |
| `/customers/hunt-gather` | 404 | deleted |  | 1 |
| `/dashboard/sites/new?p=akshith-chamarthys-first-site&unauthSignup=true` | 403 |  |  | 1 |
| `/dashboard/sites/new?p=portfolio-course-seo-and-open-graph-settings&unauthSignup=true` | 403 |  |  | 1 |
| `/dashboard/sites/new?p=valeriys-five-star-project&unauthSignup=true` | 403 |  |  | 1 |

- `/`: 1 internal link return 4xx/5xx, e.g. https://webflow.com/customers/hunt-gather (404)
- `/@alex99biz`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@am5678`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@botana86`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@boulder-team` (noindex): 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@collindjohnson` (noindex): 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@contato98`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@ddonahoo`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@diegonciox-designer`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@fieldwork`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@gabemarusca`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@iisethyii`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@info846`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@jasonmarshall`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@namitadhakad3012`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@piixel`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@pilgrims`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@waymakerlabs` (noindex): 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/@wijayantidevina`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/list/student`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/made-in-webflow/abstract`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/made-in-webflow/api-requests` (noindex): 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/made-in-webflow/bathroom`: 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/made-in-webflow/childcare-services` (noindex): 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- `/made-in-webflow/databricks-native` (noindex): 2 internal links return 4xx/5xx, e.g. https://webflow.com/memberships?utm_source=marketplace (404)
- and 119 more (run with --full)

### `canonical.mismatch` (high, 4, 4 pages)

**Fix:** Decide which URL is the real one. Make it self-canonical and 200, and make the other redirect to it or canonical to it (not both directions). Remove non-canonical URLs from the sitemap.

**Verify:** Re-crawl: canonical target returns 200, self-canonicals, and sitemap only lists canonical URLs

- `/made-in-webflow/website/agility-cc7986-17bd22`: Page is in the sitemap but canonicals to https://webflow.com/made-in-webflow/website/agility-cc7986
- `/made-in-webflow/website/building-reserves-f50073`: Page is in the sitemap but canonicals to https://webflow.com/made-in-webflow/website/building-reserves
- `/made-in-webflow/website/chroma-1-601350`: Page is in the sitemap but canonicals to https://webflow.com/made-in-webflow/website/chroma-1
- `/made-in-webflow/website/greenlite-v2-cbe561`: Page is in the sitemap but canonicals to https://webflow.com/made-in-webflow/website/greenlite-v2

### `html.thin-server-html` (medium, 110, 110 pages)

**Fix:** Render the main content on the server (SSR or static export) so crawlers and AI agents see it without running JavaScript.

**Verify:** Re-crawl: at least 100 words in server HTML, or page is noindexed

- `/@alex99biz`: Only 14 words in 562 KB of server HTML: the content is probably rendered in the browser
- `/@am5678`: Only 11 words in 555 KB of server HTML: the content is probably rendered in the browser
- `/@botana86`: Only 13 words in 555 KB of server HTML: the content is probably rendered in the browser
- `/@contato98`: Only 12 words in 555 KB of server HTML: the content is probably rendered in the browser
- `/@ddonahoo`: Only 11 words in 560 KB of server HTML: the content is probably rendered in the browser
- `/@gabemarusca`: Only 44 words in 615 KB of server HTML: the content is probably rendered in the browser
- `/@iisethyii`: Only 10 words in 560 KB of server HTML: the content is probably rendered in the browser
- `/@info846`: Only 9 words in 555 KB of server HTML: the content is probably rendered in the browser
- `/@jasonmarshall`: Only 9 words in 555 KB of server HTML: the content is probably rendered in the browser
- `/@namitadhakad3012`: Only 12 words in 555 KB of server HTML: the content is probably rendered in the browser
- `/@piixel`: Only 41 words in 562 KB of server HTML: the content is probably rendered in the browser
- `/@wijayantidevina`: Only 12 words in 555 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/abbas-site`: Only 48 words in 623 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/adicet`: Only 31 words in 602 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/agility-cc7986-17bd22`: Only 49 words in 624 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/amalfi-jet`: Only 43 words in 614 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/andrew-barrell-photography`: Only 49 words in 625 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/aodtest`: Only 28 words in 594 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/blank-site1424390704626114127`: Only 37 words in 621 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/blank-site1433960801145`: Only 48 words in 614 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/byod`: Only 26 words in 598 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/calc-extention`: Only 37 words in 614 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/calendar-0f69ea`: Only 37 words in 610 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/christmas-lights-perth`: Only 36 words in 616 KB of server HTML: the content is probably rendered in the browser
- `/made-in-webflow/website/christopher-arellano`: Only 31 words in 588 KB of server HTML: the content is probably rendered in the browser
- and 85 more (run with --full)

### `meta.description.missing` (medium, 47, 47 pages)

**Fix:** Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords.

**Verify:** Re-crawl: meta description present, 50 to 160 characters, unique across indexable pages

- `/made-in-webflow/website/abbas-site`: No meta description
- `/made-in-webflow/website/adicet`: No meta description
- `/made-in-webflow/website/aodtest`: No meta description
- `/made-in-webflow/website/aprendizado-4-30fc3a`: No meta description
- `/made-in-webflow/website/bernie-sanders-for-prez`: No meta description
- `/made-in-webflow/website/blank-site1433960801145`: No meta description
- `/made-in-webflow/website/byod`: No meta description
- `/made-in-webflow/website/calendar-0f69ea`: No meta description
- `/made-in-webflow/website/christmas-lights-perth`: No meta description
- `/made-in-webflow/website/christopher-arellano`: No meta description
- `/made-in-webflow/website/clonedbake001-f21e72`: No meta description
- `/made-in-webflow/website/clonetest-i87aqqnl`: No meta description
- `/made-in-webflow/website/dragojen-2b14b2`: No meta description
- `/made-in-webflow/website/emailtemplates`: No meta description
- `/made-in-webflow/website/eotc-week-web-ich02xns`: No meta description
- `/made-in-webflow/website/erikasf`: No meta description
- `/made-in-webflow/website/feelfreephotography`: No meta description
- `/made-in-webflow/website/firsttestayala`: No meta description
- `/made-in-webflow/website/fredbergs`: No meta description
- `/made-in-webflow/website/hair-center`: No meta description
- `/made-in-webflow/website/ivangabriel`: No meta description
- `/made-in-webflow/website/janani-fashion`: No meta description
- `/made-in-webflow/website/jonathan-matas-x-porsche-911`: No meta description
- `/made-in-webflow/website/mahfuz`: No meta description
- `/made-in-webflow/website/msvsporttest`: No meta description
- and 22 more (run with --full)

### `http.mixed-host` (medium, 6, 6 pages)

**Fix:** Rewrite internal links to use https://webflow.com (or root-relative paths) so every link resolves without a redirect.

**Verify:** Re-crawl: all internal links on the page share the site's scheme and host

- `/blog/infinite-scroll-tutorial`: Internal links use a different host or scheme from https://webflow.com, e.g. http://webflow.com/signup
- `/made-in-webflow/website/mycode-588f4e-e0a4ee3a8e5896014bde9003d`: Internal links use a different host or scheme from https://webflow.com, e.g. http://webflow.com/blog/webflow-interactions-with-gsap
- `/made-in-webflow/website/nedbouw`: Internal links use a different host or scheme from https://webflow.com, e.g. http://webflow.com/blog/webflow-interactions-with-gsap
- `/made-in-webflow/website/piotrnowicki`: Internal links use a different host or scheme from https://webflow.com, e.g. http://webflow.com/blog/webflow-interactions-with-gsap
- `/made-in-webflow/website/schaefer-autobody-centers`: Internal links use a different host or scheme from https://webflow.com, e.g. http://webflow.com/blog/webflow-interactions-with-gsap
- `/made-in-webflow/website/welcomeplatform`: Internal links use a different host or scheme from https://webflow.com, e.g. http://webflow.com/blog/webflow-interactions-with-gsap

### `h1.missing` (medium, 2, 2 pages)

**Fix:** Add one <h1> that states the page topic. Usually the visible page heading should become the h1.

**Verify:** Re-crawl: exactly one <h1>

- `/templates/html/darkly-agency-website-template`: No <h1> in server HTML
- `/templates/html/venice-blog-website-template`: No <h1> in server HTML

### `canonical.missing` (medium, 1, 1 page)

**Fix:** Add <link rel="canonical" href="https://webflow.com/list/student"> (absolute, self-referencing).

**Verify:** Re-crawl: canonical present and absolute

- `/list/student`: No rel=canonical link

### `links.redirected-internal` (low, 149, template: /made-in-webflow/ (124 of 124 pages))

**Fix:** Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links.

**Verify:** Re-crawl: internal links on the page resolve with no redirect

By target (81 distinct URLs explain 149 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `/dashboard` | 301 | redirect | `/login?r=https%3A%2F%2Fwebflow.com%2Fdashboard&m=WW91IGhhdmUgYmVlbiBsb2dnZWQgb3V0LiBQbGVhc2Ugc2lnbiBiYWNrIGluIHRvIGNvbnRpbnVlLg%3D%3D` | 149 |
| `/designer?utm_source=marketplace` | 301 | redirect | `/feature/design` | 145 |
| `/cms?utm_source=marketplace` | 301 | redirect | `/feature/cms` | 145 |
| `/ecommerce?utm_source=marketplace` | 301 | redirect | `/feature/ecommerce` | 145 |
| `/interactions-animations?utm_source=marketplace` | 301 | redirect | `/feature/interactions-animations` | 145 |
| `/seo?utm_source=marketplace` | 301 | redirect | `/feature/seo` | 145 |
| `/hosting?utm_source=marketplace` | 301 | redirect | `/feature/hosting` | 145 |
| `/blog/?utm_source=marketplace` | 301 | redirect | `/blog?utm_source=marketplace` | 145 |
| `/editor?utm_source=marketplace` | 301 | redirect | `/feature/edit-content` | 143 |
| `/contact-sales` | 301 | redirect | `/enterprise/contact-sales` | 142 |
| `/community/?utm_source=marketplace` | 301 | redirect | `/community?utm_source=marketplace` | 142 |
| `/about` | 301 | redirect | `/company/about` | 142 |
| `/careers` | 301 | redirect | `/company/careers` | 142 |
| `/affiliates` | 301 | redirect | `/solutions/affiliates` | 142 |
| `/made-in-webflow/add` | 301 | redirect | `/login?r=/made-in-webflow/add` | 11 |
| `/discover/popular` | 301 | redirect | `/made-in-webflow/popular` | 7 |
| `/feature/ai` | 301 | redirect | `/ai` | 4 |
| `/glossary` | 301 | redirect | `https://university.webflow.com/glossary` | 4 |
| `/made-in-webflow/Abstract` | 301 | redirect | `/made-in-webflow/abstract` | 1 |
| `/made-in-webflow/Api-requests` | 301 | redirect | `/made-in-webflow/api-requests` | 1 |
| `/made-in-webflow/Bathroom` | 301 | redirect | `/made-in-webflow/bathroom` | 1 |
| `/made-in-webflow/Childcare-services` | 301 | redirect | `/made-in-webflow/childcare-services` | 1 |
| `/made-in-webflow/Databricks-native` | 301 | redirect | `/made-in-webflow/databricks-native` | 1 |
| `/made-in-webflow/Expat` | 301 | redirect | `/made-in-webflow/expat` | 1 |
| `/made-in-webflow/Expo` | 301 | redirect | `/made-in-webflow/expo` | 1 |
| and 56 more | | | | |

- `/`: 4 internal links go through a redirect, e.g. https://webflow.com/feature/ai -> https://webflow.com/ai
- `/@alex99biz`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@am5678`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@botana86`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@boulder-team` (noindex): 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@collindjohnson` (noindex): 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@contato98`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@ddonahoo`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@diegonciox-designer`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@fieldwork`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@gabemarusca`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@iisethyii`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@info846`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@jasonmarshall`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@namitadhakad3012`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@piixel`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@pilgrims`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@waymakerlabs` (noindex): 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/@wijayantidevina`: 14 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/accessibility/checklist/task/optimize-text-styling-for-legibility`: 4 internal links go through a redirect, e.g. https://webflow.com/feature/ai -> https://webflow.com/ai
- `/blog/infinite-scroll-tutorial`: 4 internal links go through a redirect, e.g. https://webflow.com/feature/ai -> https://webflow.com/ai
- `/integrations/blogseo-ai`: 4 internal links go through a redirect, e.g. https://webflow.com/feature/ai -> https://webflow.com/ai
- `/list/student`: 10 internal links go through a redirect, e.g. https://webflow.com/dashboard -> https://webflow.com/login?r=https%3A%2F%2Fwebflow.com%2Fdashboard&m=WW91IGhhdmUgYmVlbiBsb2dnZWQgb3V0LiBQbGVhc2Ugc2lnbiBiYWNrIGluIHRvIGNvbnRpbnVlLg%3D%3D
- `/made-in-webflow/abstract`: 16 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- `/made-in-webflow/api-requests` (noindex): 16 internal links go through a redirect, e.g. https://webflow.com/designer?utm_source=marketplace -> https://webflow.com/feature/design
- and 124 more (run with --full)

### `images.dimensions-missing` (low, 142, template: /made-in-webflow/ (120 of 124 pages))

**Fix:** Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS).

**Verify:** Re-crawl: every <img> has width and height or an aspect-ratio

- `/`: 102 of 155 images have no width and height, e.g. https://cdn.prod.website-files.com/686294e263eb7e215bd232f7/68c9a39c128261b2128439d0_webflow-desktop.webp
- `/@alex99biz`: 3 of 3 images have no width and height, e.g. https://daks2k3a4ib2z.cloudfront.net/55183e15f95a98eb0e2b3119/551969af308d5f5e161433c7_545206beb0a2eeb00b0ef2ab_bright%20solutions%20visual7.png
- `/@am5678`: 2 of 2 images have no width and height, e.g. https://daks2k3a4ib2z.cloudfront.net/5506d1266429e1233057ff9d/201503161313.png
- `/@botana86`: 2 of 2 images have no width and height, e.g. https://daks2k3a4ib2z.cloudfront.net/56d72b56e2a9ec745ffa22f9/201603022031.png
- `/@contato98`: 2 of 2 images have no width and height, e.g. https://daks2k3a4ib2z.cloudfront.net/5603d448ca8e085154727c55/201509252156.png
- `/@ddonahoo`: 4 of 4 images have no width and height, e.g. https://daks2k3a4ib2z.cloudfront.net/55e66a24b5daada24f3334ce/5600b5679e447d140ae9db22_Icon%20-%20The%20Story%20Trader.png
- `/@diegonciox-designer`: 4 of 5 images have no width and height, e.g. https://cdn.prod.website-files.com/64c5500c4fbe08b47fdcb9b5/685b3ca22860be9d3b6d6b1e_6833af6090c60fba0112bc21_Foto-retrato.png
- `/@fieldwork`: 3 of 4 images have no width and height, e.g. https://cdn.prod.website-files.com/632e1487eb0dd30e0cdc4f8a/697bb67c1f6ec8912809226e_6972aba6805501417c2d0049_Fieldwork_Profile-Image.png
- `/@gabemarusca`: 12 of 12 images have no width and height, e.g. https://uploads-ssl.webflow.com/60c25da06fa03f3a345ab20a/65e08cb56d408e4dbf29a9e9_FINAL%2BGabe%2BMarusca%2B.jpg
- `/@iisethyii`: 3 of 3 images have no width and height, e.g. https://daks2k3a4ib2z.cloudfront.net/54d80545e83f58fe18e7a18e/201502091654.png
- `/@info846`: 2 of 2 images have no width and height, e.g. https://daks2k3a4ib2z.cloudfront.net/5555acf47dd033d22b5758e9/201505151451.png
- `/@jasonmarshall`: 2 of 2 images have no width and height, e.g. https://daks2k3a4ib2z.cloudfront.net/56051907116142ba777071eb/201509251430.png
- `/@namitadhakad3012`: 2 of 2 images have no width and height, e.g. https://daks2k3a4ib2z.cloudfront.net/57b82210186c098b38c1373a/201608201024.png
- `/@piixel`: 3 of 3 images have no width and height, e.g. https://uploads-ssl.webflow.com/62c0edd9ea53d41d05f47ce8/65cdf999d363adbce48d26a5_favicon-256_v2.png
- `/@pilgrims`: 3 of 3 images have no width and height, e.g. https://uploads-ssl.webflow.com/623d30d2a3a9ee00f7d313be/64cc177b9ebc250778e40cf6_Vector.png
- `/@wijayantidevina`: 2 of 2 images have no width and height, e.g. https://daks2k3a4ib2z.cloudfront.net/5569884d53e736135d92e12f/201505301545.png
- `/accessibility/checklist/task/optimize-text-styling-for-legibility`: 14 of 16 images have no width and height, e.g. https://cdn.prod.website-files.com/686294e263eb7e215bd232f7/68c9a39c128261b2128439d0_webflow-desktop.webp
- `/blog/infinite-scroll-tutorial`: 15 of 76 images have no width and height, e.g. https://cdn.prod.website-files.com/686294e263eb7e215bd232f7/68c9a39c128261b2128439d0_webflow-desktop.webp
- `/integrations/blogseo-ai`: 17 of 27 images have no width and height, e.g. https://cdn.prod.website-files.com/686294e263eb7e215bd232f7/68c9a39c128261b2128439d0_webflow-desktop.webp
- `/list/student`: 115 of 115 images have no width and height, e.g. https://cdn.prod.website-files.com/64da807a9aa000087e97b92a/64da807a9aa000087e97ba6b_designer.png
- `/made-in-webflow/abstract`: 33 of 33 images have no width and height, e.g. https://uploads-ssl.webflow.com/65cd46e4a1caef9c8158f97f/65d74627919e2cd970344aac_iridescent-ai-thumbnail.jpg
- `/made-in-webflow/bathroom`: 19 of 19 images have no width and height, e.g. https://daks2k3a4ib2z.cloudfront.net/57791ab01a78df735707e6c0/578782089bdd7b7161e6fa8c_Webflow-thumbnail.jpg
- `/made-in-webflow/expat`: 6 of 6 images have no width and height, e.g. https://daks2k3a4ib2z.cloudfront.net/57dbad893ef63fcd43084b77/585b29531babe5ee1387559f_Screen%20Shot%202016-12-22%20at%2001.15.40.png
- `/made-in-webflow/expo`: 13 of 13 images have no width and height, e.g. https://uploads-ssl.webflow.com/60e48ab2125e1c756f9d63c8/63e6a1d1f5cfe442ccf8d0d8_event-webflow-template.png
- `/made-in-webflow/googlegcp`: 6 of 6 images have no width and height, e.g. https://screenshots.webflow.com/sites/617304b228c1161f124ccbdc/20220920155705_93e677fc1ad446626cfc6f001d4aa9f1.png
- and 117 more (run with --full)

### `og.missing` (low, 123, template: /made-in-webflow/ (113 of 124 pages))

**Fix:** Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL).

**Verify:** Re-crawl: og:title, og:description and og:image all present

- `/@am5678`: Missing og:image
- `/@botana86`: Missing og:image
- `/@contato98`: Missing og:image
- `/@iisethyii`: Missing og:image
- `/@info846`: Missing og:image
- `/@jasonmarshall`: Missing og:image
- `/@namitadhakad3012`: Missing og:image
- `/@wijayantidevina`: Missing og:image
- `/accessibility/checklist/task/optimize-text-styling-for-legibility`: Missing og:image
- `/integrations/blogseo-ai`: Missing og:image
- `/made-in-webflow/website/-ig0a8lg8`: Missing og:image
- `/made-in-webflow/website/2015-annual-report`: Missing og:image
- `/made-in-webflow/website/abbas-site`: Missing og:description, og:image
- `/made-in-webflow/website/acme-inc-072e0a`: Missing og:image
- `/made-in-webflow/website/adicet`: Missing og:description, og:image
- `/made-in-webflow/website/agility-cc7986-17bd22`: Missing og:image
- `/made-in-webflow/website/akshith-chamarthys-first-site`: Missing og:image
- `/made-in-webflow/website/amalfi-jet`: Missing og:image
- `/made-in-webflow/website/andrew-barrell-photography`: Missing og:image
- `/made-in-webflow/website/aodtest`: Missing og:description, og:image
- `/made-in-webflow/website/aprendizado-4-30fc3a`: Missing og:description, og:image
- `/made-in-webflow/website/atlas-artists`: Missing og:image
- `/made-in-webflow/website/atnotera`: Missing og:image
- `/made-in-webflow/website/bernie-sanders-for-prez`: Missing og:description, og:image
- `/made-in-webflow/website/blank-site1424390704626114127`: Missing og:image
- and 98 more (run with --full)

### `meta.description.length` (low, 49, 49 pages)

**Fix:** Trim to 155 characters, front-loading the value.

**Verify:** Re-crawl: description is 50 to 160 characters

- `/@diegonciox-designer`: Meta description is 471 characters
- `/@fieldwork`: Meta description is 841 characters
- `/@iisethyii`: Meta description is 44 characters
- `/@info846`: Meta description is 45 characters
- `/@pilgrims`: Meta description is 889 characters
- `/accessibility/checklist/task/optimize-text-styling-for-legibility`: Meta description is 265 characters
- `/made-in-webflow/website/2015-annual-report`: Meta description is 304 characters
- `/made-in-webflow/website/acme-inc-072e0a`: Meta description is 716 characters
- `/made-in-webflow/website/agility-cc7986-17bd22`: Meta description is 47 characters
- `/made-in-webflow/website/akshith-chamarthys-first-site`: Meta description is 30 characters
- `/made-in-webflow/website/amalfi-jet`: Meta description is 11 characters
- `/made-in-webflow/website/andrew-barrell-photography`: Meta description is 47 characters
- `/made-in-webflow/website/blank-site1424390704626114127`: Meta description is 6 characters
- `/made-in-webflow/website/blockydevs`: Meta description is 173 characters
- `/made-in-webflow/website/building-reserves-f50073`: Meta description is 487 characters
- `/made-in-webflow/website/calamari-en`: Meta description is 209 characters
- `/made-in-webflow/website/calc-extention`: Meta description is 14 characters
- `/made-in-webflow/website/commercetemplate-showcase`: Meta description is 942 characters
- `/made-in-webflow/website/countdown-c35715`: Meta description is 30 characters
- `/made-in-webflow/website/dr-abidias-barros`: Meta description is 18 characters
- `/made-in-webflow/website/exraven-menu`: Meta description is 11 characters
- `/made-in-webflow/website/ezbusiness`: Meta description is 316 characters
- `/made-in-webflow/website/hair-by-gity`: Meta description is 424 characters
- `/made-in-webflow/website/horizontal-scrolling-of-product-cards`: Meta description is 365 characters
- `/made-in-webflow/website/innovations-salon-spa`: Meta description is 477 characters
- and 24 more (run with --full)

### `images.alt-missing` (low, 3, 3 pages)

**Fix:** Add alt text describing the image content. Use alt="" only for purely decorative images.

**Verify:** Re-crawl: every <img> has an alt attribute

- `/blog/infinite-scroll-tutorial`: 8 of 76 images have no alt attribute, e.g. https://cdn.prod.website-files.com/687e8d1b96312cc631cafec7/68c487ecb3d717405e29d92e_601081803fb5edb14edea11f_6002086f72b72706ad01dc24_image1.png
- `/templates/html/darkly-agency-website-template`: 4 of 112 images have no alt attribute, e.g. https://cdn.prod.website-files.com/5e593fb060cf87bbaf75dd20/67192b82671ac33888009e55_X.svg
- `/templates/html/venice-blog-website-template`: 6 of 125 images have no alt attribute, e.g. https://cdn.prod.website-files.com/5e593fb060cf877cf875dd1f/61b9f6b6be6a801d7ffc996f_61a64e515de48ecba394a259_Interaction.jpeg

### `h1.multiple` (low, 1, 1 page)

**Fix:** Keep one <h1> for the page topic, demote the rest to <h2>.

**Verify:** Re-crawl: exactly one <h1>

- `/`: 2 <h1> elements: "Build for what’s next", "#MadeinWebflow"

### `http.origin-redirect` (low, 1, 1 page)

**Fix:** Redirect http://www.webflow.com/ straight to https://webflow.com/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly.

**Verify:** Re-crawl: each origin variant reaches the canonical origin in at most one hop

- `http://www.webflow.com/`: http://www.webflow.com/ takes 2 hops to reach https://webflow.com/

### `sitemap.no-lastmod` (low, 1, 1 page)

**Fix:** Emit <lastmod> (ISO 8601 date) from the page's real modification date. Google uses it to prioritise recrawls when it is accurate; leave it out rather than fake it.

**Verify:** Re-crawl: sitemap entries carry <lastmod>

- `/sitemap.xml`: Sitemap lists 124729 URLs with no <lastmod> on any of them

### `sitemap.orphan` (low, 1, 1 page)

**Fix:** Add the URL to the sitemap, or noindex it if it should not rank.

**Verify:** Re-crawl: URL appears in the sitemap

- `/`: Indexable page reachable by crawl but not listed in the sitemap

### `title.length` (low, 1, 1 page)

**Fix:** Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news.

**Verify:** Re-crawl: title is 10 to 70 characters

- `/made-in-webflow/website/schaefer-autobody-centers`: Title is 73 characters: "Schaefer Autobody Centers — Missouri & Illinois Collision Group - Webflow"
