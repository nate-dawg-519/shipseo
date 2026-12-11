## ShipSEO: 117 fixed, 234 still open, 5 new

Before: 354 findings across 120 pages. After: 239 findings across 121 pages.

### Fixed in this change (117)

| Check | URL | Evidence |
|---|---|---|
| `canonical.missing` | `/` | No rel=canonical link |
| `canonical.missing` | `/authors/` | No rel=canonical link |
| `canonical.missing` | `/blog/` | No rel=canonical link |
| `canonical.missing` | `/blog/11ties/` | No rel=canonical link |
| `canonical.missing` | `/blog/11ty-conf-final-week/` | No rel=canonical link |
| `canonical.missing` | `/blog/2million/` | No rel=canonical link |
| `canonical.missing` | `/blog/build-awesome/` | No rel=canonical link |
| `canonical.missing` | `/blog/canary-eleventy-v3/` | No rel=canonical link |
| `canonical.missing` | `/blog/certification/` | No rel=canonical link |
| `canonical.missing` | `/blog/collaborative-editing/` | No rel=canonical link |
| `canonical.missing` | `/blog/community-survey-2025/` | No rel=canonical link |
| `canonical.missing` | `/blog/community-survey-results/` | No rel=canonical link |
| `canonical.missing` | `/blog/dependency-watch/` | No rel=canonical link |
| `canonical.missing` | `/blog/discord/` | No rel=canonical link |
| `canonical.missing` | `/blog/eight-million/` | No rel=canonical link |
| `canonical.missing` | `/blog/eleventy-oss/` | No rel=canonical link |
| `canonical.missing` | `/blog/eleventy-v1-beta/` | No rel=canonical link |
| `canonical.missing` | `/blog/eleventy-v2-beta/` | No rel=canonical link |
| `canonical.missing` | `/blog/eleventy-v3/` | No rel=canonical link |
| `canonical.missing` | `/blog/github-issues/` | No rel=canonical link |
| `canonical.missing` | `/blog/james-williamson/` | No rel=canonical link |
| `canonical.missing` | `/blog/jamstack-survey/` | No rel=canonical link |
| `canonical.missing` | `/blog/new-mascot-from-geri-coady/` | No rel=canonical link |
| `canonical.missing` | `/blog/newstack/` | No rel=canonical link |
| `canonical.missing` | `/blog/product-hunt/` | No rel=canonical link |
| `canonical.missing` | `/blog/register-for-11ty-conf/` | No rel=canonical link |
| `canonical.missing` | `/blog/seven-million/` | No rel=canonical link |
| `canonical.missing` | `/blog/six-million/` | No rel=canonical link |
| `canonical.missing` | `/blog/sponsorship-tiers/` | No rel=canonical link |
| `canonical.missing` | `/blog/state-of-eleventy-2020/` | No rel=canonical link |
| `canonical.missing` | `/blog/state-of-eleventy-2022/` | No rel=canonical link |
| `canonical.missing` | `/blog/state-of-js/` | No rel=canonical link |
| `canonical.missing` | `/blog/static-feedback/` | No rel=canonical link |
| `canonical.missing` | `/blog/stickers/` | No rel=canonical link |
| `canonical.missing` | `/blog/survey-awesome/` | No rel=canonical link |
| `canonical.missing` | `/blog/three-million/` | No rel=canonical link |
| `canonical.missing` | `/blog/three-point-oh-beta-one/` | No rel=canonical link |
| `canonical.missing` | `/docs/` | No rel=canonical link |
| `canonical.missing` | `/docs/advanced-order/` | No rel=canonical link |
| `canonical.missing` | `/docs/api-services/` | No rel=canonical link |
| `canonical.missing` | `/docs/cjs-esm/` | No rel=canonical link |
| `canonical.missing` | `/docs/code-of-conduct/` | No rel=canonical link |
| `canonical.missing` | `/docs/collections/` | No rel=canonical link |
| `canonical.missing` | `/docs/community/` | No rel=canonical link |
| `canonical.missing` | `/docs/config-shapes/` | No rel=canonical link |
| `canonical.missing` | `/docs/copy/` | No rel=canonical link |
| `canonical.missing` | `/docs/credits/` | No rel=canonical link |
| `canonical.missing` | `/docs/data-cascade/` | No rel=canonical link |
| `canonical.missing` | `/docs/data-configuration/` | No rel=canonical link |
| `canonical.missing` | `/docs/data-deep-merge/` | No rel=canonical link |
| | and 67 more | |

### Fixed, but not by this change (3)

| Check | URL | Evidence |
|---|---|---|
| `http.not-200` | `/docs/sites/` | Returns no response (refused: host not allowed) and is in the sitemap |
| `http.origin-redirect` | `http://11ty.dev/` | http://11ty.dev/ does not respond (timeout after 15000ms) |
| `links.redirected-internal` | `/docs/filters/slugify/` | 1 internal link go through a redirect, e.g. https://www.11ty.dev/docs/memoize -> https://www.11ty.dev/docs/filters/ |

### Still open (234)

| Check | URL | Evidence |
|---|---|---|
| `links.broken-internal` | `/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/authors/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/11ties/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/11ty-conf-final-week/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/2million/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/build-awesome/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/canary-eleventy-v3/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/certification/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/collaborative-editing/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/community-survey-2025/` | 2 internal links return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/community-survey-results/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/dependency-watch/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/discord/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/eight-million/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/eleventy-oss/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/eleventy-v1-beta/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/eleventy-v2-beta/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/eleventy-v3/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/github-issues/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/james-williamson/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/jamstack-survey/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/new-mascot-from-geri-coady/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/newstack/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/product-hunt/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/register-for-11ty-conf/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/seven-million/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/six-million/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/sponsorship-tiers/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/state-of-eleventy-2020/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/state-of-eleventy-2022/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/state-of-js/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/static-feedback/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/stickers/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/survey-awesome/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/three-million/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/blog/three-point-oh-beta-one/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/advanced-order/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/api-services/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/cjs-esm/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/code-of-conduct/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/collections/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/community/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/config-shapes/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/copy/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/credits/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/data-cascade/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/data-configuration/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| `links.broken-internal` | `/docs/data-deep-merge/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (0) |
| | and 184 more | |

### New since the baseline (5)

> New findings after a fix usually mean the fix introduced a regression. Check these before merging.

| Check | URL | Evidence |
|---|---|---|
| `http.not-200` | `https://www.speedlify.dev/group/11ty-community/` | Returns no response (refused: host not allowed) and is linked internally |
| `links.broken-internal` | `/docs/sites/` | 1 internal link return 4xx/5xx, e.g. https://www.11ty.dev/speedlify/ (404) |
| `title.duplicate` | `/docs/sites/` | Title "Eleventy Documentation — Eleventy" is shared by 3 indexable pages |
| `meta.description.duplicate` | `/docs/sites/` | Meta description is shared by 3 indexable pages |
| `meta.description.length` | `/docs/sites/` | Meta description is 33 characters |

