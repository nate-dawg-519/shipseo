## ShipSEO: 118 fixed, 128 still open, 38 new

Before: 247 findings across 120 pages. After: 166 findings across 120 pages.

### Fixed in this change (118)

| Check | URL | Evidence |
|---|---|---|
| `canonical.missing` | `/` | No rel=canonical link |
| `canonical.missing` | `/authors/` | No rel=canonical link |
| `canonical.missing` | `/blog/` | No rel=canonical link |
| `canonical.missing` | `/blog/11ties/` | No rel=canonical link |
| `canonical.missing` | `/blog/2million/` | No rel=canonical link |
| `canonical.missing` | `/blog/awesome-possum/` | No rel=canonical link |
| `canonical.missing` | `/blog/bbv8/` | No rel=canonical link |
| `canonical.missing` | `/blog/build-awesome-pro/` | No rel=canonical link |
| `canonical.missing` | `/blog/certification/` | No rel=canonical link |
| `canonical.missing` | `/blog/community-survey-results/` | No rel=canonical link |
| `canonical.missing` | `/blog/conference-cfp/` | No rel=canonical link |
| `canonical.missing` | `/blog/conference/` | No rel=canonical link |
| `canonical.missing` | `/blog/discord/` | No rel=canonical link |
| `canonical.missing` | `/blog/eleventy-font-awesome/` | No rel=canonical link |
| `canonical.missing` | `/blog/eleventy-oss/` | No rel=canonical link |
| `canonical.missing` | `/blog/eleventy-v1-beta/` | No rel=canonical link |
| `canonical.missing` | `/blog/eleventy-v2/` | No rel=canonical link |
| `canonical.missing` | `/blog/eleventy-v3/` | No rel=canonical link |
| `canonical.missing` | `/blog/espbn/` | No rel=canonical link |
| `canonical.missing` | `/blog/github-issues/` | No rel=canonical link |
| `canonical.missing` | `/blog/james-williamson/` | No rel=canonical link |
| `canonical.missing` | `/blog/jamstack-survey-2022/` | No rel=canonical link |
| `canonical.missing` | `/blog/jamstack-survey/` | No rel=canonical link |
| `canonical.missing` | `/blog/merch/` | No rel=canonical link |
| `canonical.missing` | `/blog/new-mascot-from-geri-coady/` | No rel=canonical link |
| `canonical.missing` | `/blog/newstack/` | No rel=canonical link |
| `canonical.missing` | `/blog/npm-security/` | No rel=canonical link |
| `canonical.missing` | `/blog/product-hunt/` | No rel=canonical link |
| `canonical.missing` | `/blog/review-2025/` | No rel=canonical link |
| `canonical.missing` | `/blog/seven-million/` | No rel=canonical link |
| `canonical.missing` | `/blog/six-million/` | No rel=canonical link |
| `canonical.missing` | `/blog/state-of-eleventy-2020/` | No rel=canonical link |
| `canonical.missing` | `/blog/state-of-js/` | No rel=canonical link |
| `canonical.missing` | `/blog/static-feedback/` | No rel=canonical link |
| `canonical.missing` | `/blog/stickers/` | No rel=canonical link |
| `canonical.missing` | `/blog/survey-awesome/` | No rel=canonical link |
| `canonical.missing` | `/blog/sustainability-fundraising/` | No rel=canonical link |
| `canonical.missing` | `/blog/three-million/` | No rel=canonical link |
| `canonical.missing` | `/docs/` | No rel=canonical link |
| `canonical.missing` | `/docs/accessibility/` | No rel=canonical link |
| `canonical.missing` | `/docs/advanced-order/` | No rel=canonical link |
| `canonical.missing` | `/docs/api-services/` | No rel=canonical link |
| `canonical.missing` | `/docs/cjs-esm/` | No rel=canonical link |
| `canonical.missing` | `/docs/code-of-conduct/` | No rel=canonical link |
| `canonical.missing` | `/docs/collections/` | No rel=canonical link |
| `canonical.missing` | `/docs/community/` | No rel=canonical link |
| `canonical.missing` | `/docs/config-shapes/` | No rel=canonical link |
| `canonical.missing` | `/docs/copy/` | No rel=canonical link |
| `canonical.missing` | `/docs/create-plugin/` | No rel=canonical link |
| `canonical.missing` | `/docs/custom-tags/` | No rel=canonical link |
| | and 68 more | |

### Fixed, but not by this change (1)

| Check | URL | Evidence |
|---|---|---|
| `http.origin-redirect` | `http://11ty.dev/` | http://11ty.dev/ takes 2 hops to reach https://www.11ty.dev/ |

### Still open (128)

| Check | URL | Evidence |
|---|---|---|
| `title.duplicate` | `/docs/accessibility/` | Title "Eleventy Documentation — Eleventy" is shared by 3 indexable pages |
| `title.duplicate` | `/docs/i18n/` | Title "Internationalization (i18n) — Eleventy" is shared by 2 indexable pages |
| `title.duplicate` | `/docs/local-installation/` | Title "Eleventy Documentation — Eleventy" is shared by 3 indexable pages |
| `title.duplicate` | `/docs/plugins/i18n/` | Title "Internationalization (i18n) — Eleventy" is shared by 2 indexable pages |
| `title.duplicate` | `/docs/supporters/` | Title "Eleventy Documentation — Eleventy" is shared by 3 indexable pages |
| `title.missing` | `/imports/facepile.html` | No <title> element in server HTML |
| `title.missing` | `/imports/supporters.html` | No <title> element in server HTML |
| `canonical.missing` | `/imports/facepile.html` | No rel=canonical link |
| `canonical.missing` | `/imports/supporters.html` | No rel=canonical link |
| `h1.missing` | `/docs/local-installation/` | No <h1> in server HTML |
| `h1.missing` | `/imports/facepile.html` | No <h1> in server HTML |
| `h1.missing` | `/imports/supporters.html` | No <h1> in server HTML |
| `html.thin-server-html` | `/imports/supporters.html` | Only 0 words in 127 KB of server HTML: the content is probably rendered in the browser |
| `html.viewport-missing` | `/imports/facepile.html` | No viewport meta tag, page will fail mobile-friendly checks |
| `html.viewport-missing` | `/imports/supporters.html` | No viewport meta tag, page will fail mobile-friendly checks |
| `meta.description.duplicate` | `/docs/accessibility/` | Meta description is shared by 3 indexable pages |
| `meta.description.duplicate` | `/docs/i18n/` | Meta description is shared by 2 indexable pages |
| `meta.description.duplicate` | `/docs/local-installation/` | Meta description is shared by 3 indexable pages |
| `meta.description.duplicate` | `/docs/plugins/i18n/` | Meta description is shared by 2 indexable pages |
| `meta.description.duplicate` | `/docs/supporters/` | Meta description is shared by 3 indexable pages |
| `meta.description.missing` | `/imports/facepile.html` | No meta description |
| `meta.description.missing` | `/imports/supporters.html` | No meta description |
| `ai.llms-txt-missing` | `/llms.txt` | No /llms.txt (404) |
| `html.lang-missing` | `/imports/facepile.html` | <html> has no lang attribute |
| `html.lang-missing` | `/imports/supporters.html` | <html> has no lang attribute |
| `html.thin-server-html` | `/imports/facepile.html` | Only 63 words of text in server HTML |
| `links.redirected-internal` | `/blog/eleventy-v2/` | 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/performance/ -> https://www.11ty.dev/docs/why/ |
| `links.redirected-internal` | `/docs/create-plugin/` | 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/plugins/official/ -> https://www.11ty.dev/docs/plugins/ |
| `meta.description.length` | `/` | Meta description is 43 characters |
| `meta.description.length` | `/authors/` | Meta description is 18 characters |
| `meta.description.length` | `/blog/` | Meta description is 15 characters |
| `meta.description.length` | `/blog/2million/` | Meta description is 37 characters |
| `meta.description.length` | `/blog/conference/` | Meta description is 44 characters |
| `meta.description.length` | `/blog/discord/` | Meta description is 35 characters |
| `meta.description.length` | `/blog/eleventy-font-awesome/` | Meta description is 39 characters |
| `meta.description.length` | `/blog/eleventy-v2/` | Meta description is 46 characters |
| `meta.description.length` | `/blog/eleventy-v3/` | Meta description is 44 characters |
| `meta.description.length` | `/blog/jamstack-survey-2022/` | Meta description is 49 characters |
| `meta.description.length` | `/blog/new-mascot-from-geri-coady/` | Meta description is 48 characters |
| `meta.description.length` | `/blog/product-hunt/` | Meta description is 39 characters |
| `meta.description.length` | `/blog/review-2025/` | Meta description is 35 characters |
| `meta.description.length` | `/blog/seven-million/` | Meta description is 39 characters |
| `meta.description.length` | `/blog/six-million/` | Meta description is 37 characters |
| `meta.description.length` | `/blog/stickers/` | Meta description is 44 characters |
| `meta.description.length` | `/blog/sustainability-fundraising/` | Meta description is 47 characters |
| `meta.description.length` | `/blog/three-million/` | Meta description is 39 characters |
| `meta.description.length` | `/docs/` | Meta description is 26 characters |
| `meta.description.length` | `/docs/accessibility/` | Meta description is 33 characters |
| `meta.description.length` | `/docs/advanced-order/` | Meta description is 30 characters |
| `meta.description.length` | `/docs/api-services/` | Meta description is 23 characters |
| | and 78 more | |

### New since the baseline (38)

> New findings after a fix usually mean the fix introduced a regression. Check these before merging.

| Check | URL | Evidence |
|---|---|---|
| `links.broken-internal` | `/blog/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/11ties/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/2million/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/awesome-possum/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/bbv8/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/build-awesome-pro/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/certification/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/community-survey-results/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/conference-cfp/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/conference/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/discord/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/eleventy-font-awesome/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/eleventy-oss/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/eleventy-v1-beta/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/eleventy-v2/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/eleventy-v3/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/espbn/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/github-issues/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/james-williamson/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/jamstack-survey-2022/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/jamstack-survey/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/merch/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/new-mascot-from-geri-coady/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/newstack/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/npm-security/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/product-hunt/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/review-2025/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/seven-million/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/six-million/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/state-of-eleventy-2020/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/state-of-js/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/static-feedback/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/stickers/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/survey-awesome/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/sustainability-fundraising/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/blog/three-million/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/docs/community/` | 2 internal links return 4xx/5xx, e.g. https://www.11ty.dev/blog/feed.xml (404) |
| `links.broken-internal` | `/docs/tutorials/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/docs/quicktips/feed.xml (404) |

