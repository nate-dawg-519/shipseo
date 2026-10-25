# Writing titles and descriptions

The crawler flags the problem. You write the words. These are the rules.

## Titles

- 40 to 60 characters. The check allows 10 to 70, aim for the middle.
- Shape: `what the page is` + `why it matters or for whom` + `| Brand`. Follow the separator and brand placement the site already uses. Look at three existing titles first.
- The primary topic goes first. Nobody searches for the brand name on an inner page.
- One title per page. If two pages would get the same title, the pages are duplicates: say so in the PR instead of inventing a difference.
- Match page type: a pricing page says Pricing, a comparison says `A vs B`, a how-to starts with How to, a news article keeps its headline (trimmed, not rewritten).
- No years unless the page is about that year. No "Best", "Top", "Ultimate" unless the page is a ranked list. No exclamation marks, no ALL CAPS, no emoji.
- For a news or blog headline over 70 characters: cut clauses from the end, keep the subject and the verb. Do not change the meaning. If it cannot be cut without losing the point, leave it and defer the finding with "headline, left as written".

## Meta descriptions

- 120 to 155 characters. The check allows 50 to 160.
- One or two sentences that say what the reader gets on this page. Write it from the page's first paragraph or its `h1` and first `h2`s. Do not summarise the whole site.
- Plain statements. No "Discover", "Unlock", "Dive into", "In this article we". No question openers.
- Include the topic words once, naturally. Never a list of keywords.
- Unique per page. A template like `Read about {title} on Brand.` is worse than nothing because it creates `meta.description.duplicate` findings. If you must template, include something page-specific and verify no two pages collide.
- British or American spelling to match the site.

## Open Graph

`og:title` is the title without the `| Brand` suffix. `og:description` is the meta description. `og:image` must be an absolute URL to an existing image, 1200x630 where possible. If the site has no suitable image, use the logo and say so in the PR. Never point `og:image` at a file that does not exist.

## Alt text

Describe what is in the image for someone who cannot see it, in one phrase: `Raspberry Pi 5 mounted in a metal case with a fan`. Not `image`, not `photo`, not the filename, not a keyword list. Decorative images (dividers, background textures, icons next to visible text) get `alt=""`.

## Structured data

Only properties with values visible on the site. A missing property is fine. A wrong property is a manual action. `url` and `@id` are absolute. `logo` points at an existing file. `sameAs` lists the social URLs from the footer, nothing else.

## llms.txt

```
# Brand name

> One sentence on what the site is, from the home page description.

## Section name (one per top-level path with more than two pages)

- [Page title](https://site/path/): meta description, one line
```

Keep it under 200 lines. Link only indexable, canonical, 200 pages.
