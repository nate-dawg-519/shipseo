# ShipSEO report: https://docs.github.com

Crawled 150 pages (150 indexable) in 98.4s on 2026-10-28 01:38 UTC. **Partial crawl:** crawl stopped at --max 150 with 90 queued URLs left.

**543 findings.** 503 can be fixed safely today, 40 need a decision.

## Site

- Platform: Next.js
- Sections crawled: /en/ 148, /(top level) 2
- Sitemap: not found
- robots.txt: 1 groups, 0 Sitemap lines
- AI crawlers: allowed in robots.txt, allowed at the edge; llms.txt present (117 links)
- Origin variants (http, www): 1 of 1 need a redirect fix
- Internal link targets checked: 1000 of 1000
- Hosts contacted: docs.github.com; nothing off-site

Deeper checks (real Core Web Vitals, rankings, AI search citations) are available with your own keys: run `shipseo connect`.

## Ship today

Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `sitemap.missing` | high | 1 page | Generate an XML sitemap listing every indexable 200 URL with its canonical form, serve it at /sitemap.xml and reference it from robots.txt. |
| `canonical.missing` | medium | template: /en/ (148 of 148 pages) | Add <link rel="canonical" href="https://docs.github.com/en"> (absolute, self-referencing). |
| `hreflang.no-self` | medium | template: /en/ (148 of 148 pages) | Every page in a hreflang set must include a self-referencing entry. Add this page's own URL with its own language code to its alternates. |
| `og.missing` | low | template: /en/ (148 of 148 pages) | Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL). |
| `images.dimensions-missing` | low | 41 pages | Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS). |
| `links.redirected-internal` | low | 13 pages | Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links. |
| `robots.no-sitemap-directive` | low | 1 page | Append "Sitemap: https://docs.github.com/sitemap.xml" to robots.txt. |

## Needs a decision

Changes an existing value or a policy. The recipe is the recommendation; the owner decides.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `html.thin-server-html` | medium | 9 pages | Render the main content on the server (SSR or static export) so crawlers and AI agents see it without running JavaScript. |
| `meta.description.duplicate` | medium | 3 pages | Write a description specific to this page's content. |

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `meta.description.length` | low | 26 pages | Trim to 155 characters, front-loading the value. |
| `title.length` | low | 2 pages | Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news. |

## Passed

33 of 44 checks found nothing:

- http, www and non-www all reach the site in one hop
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
- Declared sitemaps exist
- Sitemap is valid XML
- Sitemap carries lastmod
- Every indexable page is in the sitemap
- No broken internal links
- All JSON-LD parses
- All JSON-LD has @context
- Home page has Organization or WebSite schema
- og:image URLs resolve
- html lang set
- Viewport meta present
- Images have alt text
- hreflang codes are valid
- hreflang links are reciprocal
- hreflang alternates resolve
- AI citation bots allowed in robots.txt
- AI citation bots not blocked at the edge
- llms.txt present
- llms.txt has an H1 and links

## Counts

| Severity | Findings |
|---|---:|
| critical | 0 |
| high | 1 |
| medium | 303 |
| low | 239 |

## Details

### `sitemap.missing` (high, 1, 1 page)

**Fix:** Generate an XML sitemap listing every indexable 200 URL with its canonical form, serve it at /sitemap.xml and reference it from robots.txt.

**Verify:** Re-crawl: sitemap found, valid XML, lists the crawled pages

- `/sitemap.xml`: No sitemap found. Tried: https://docs.github.com/sitemap.xml, https://docs.github.com/sitemap_index.xml

### `canonical.missing` (medium, 149, template: /en/ (148 of 148 pages))

**Fix:** Add <link rel="canonical" href="https://docs.github.com/en"> (absolute, self-referencing).

**Verify:** Re-crawl: canonical present and absolute

- `/en`: No rel=canonical link
- `/en/account-and-profile`: No rel=canonical link
- `/en/actions`: No rel=canonical link
- `/en/apps`: No rel=canonical link
- `/en/authentication`: No rel=canonical link
- `/en/billing`: No rel=canonical link
- `/en/code-security`: No rel=canonical link
- `/en/code-security/how-tos/find-and-fix-code-vulnerabilities`: No rel=canonical link
- `/en/code-security/how-tos/maintain-quality-code`: No rel=canonical link
- `/en/code-security/how-tos/secure-at-scale`: No rel=canonical link
- `/en/code-security/how-tos/secure-your-secrets`: No rel=canonical link
- `/en/code-security/how-tos/secure-your-supply-chain`: No rel=canonical link
- `/en/codespaces`: No rel=canonical link
- `/en/communities`: No rel=canonical link
- `/en/contributing`: No rel=canonical link
- `/en/copilot`: No rel=canonical link
- `/en/copilot/get-started/plans`: No rel=canonical link
- `/en/copilot/how-tos/copilot-cli`: No rel=canonical link
- `/en/copilot/how-tos/use-copilot-agents/cloud-agent`: No rel=canonical link
- `/en/copilot/tutorials`: No rel=canonical link
- `/en/copilot/tutorials/copilot-cookbook`: No rel=canonical link
- `/en/copilot/tutorials/customization-library`: No rel=canonical link
- `/en/desktop`: No rel=canonical link
- `/en/discussions`: No rel=canonical link
- `/en/education`: No rel=canonical link
- and 124 more (run with --full)

### `hreflang.no-self` (medium, 149, template: /en/ (148 of 148 pages))

**Fix:** Every page in a hreflang set must include a self-referencing entry. Add this page's own URL with its own language code to its alternates.

**Verify:** Re-crawl: the page's hreflang set includes its own URL

- `/en`: Page lists 8 hreflang alternates but not itself
- `/en/account-and-profile`: Page lists 8 hreflang alternates but not itself
- `/en/actions`: Page lists 8 hreflang alternates but not itself
- `/en/apps`: Page lists 8 hreflang alternates but not itself
- `/en/authentication`: Page lists 8 hreflang alternates but not itself
- `/en/billing`: Page lists 8 hreflang alternates but not itself
- `/en/code-security`: Page lists 8 hreflang alternates but not itself
- `/en/code-security/how-tos/find-and-fix-code-vulnerabilities`: Page lists 8 hreflang alternates but not itself
- `/en/code-security/how-tos/maintain-quality-code`: Page lists 8 hreflang alternates but not itself
- `/en/code-security/how-tos/secure-at-scale`: Page lists 8 hreflang alternates but not itself
- `/en/code-security/how-tos/secure-your-secrets`: Page lists 8 hreflang alternates but not itself
- `/en/code-security/how-tos/secure-your-supply-chain`: Page lists 8 hreflang alternates but not itself
- `/en/codespaces`: Page lists 8 hreflang alternates but not itself
- `/en/communities`: Page lists 8 hreflang alternates but not itself
- `/en/contributing`: Page lists 8 hreflang alternates but not itself
- `/en/copilot`: Page lists 8 hreflang alternates but not itself
- `/en/copilot/get-started/plans`: Page lists 8 hreflang alternates but not itself
- `/en/copilot/how-tos/copilot-cli`: Page lists 8 hreflang alternates but not itself
- `/en/copilot/how-tos/use-copilot-agents/cloud-agent`: Page lists 8 hreflang alternates but not itself
- `/en/copilot/tutorials`: Page lists 8 hreflang alternates but not itself
- `/en/copilot/tutorials/copilot-cookbook`: Page lists 8 hreflang alternates but not itself
- `/en/copilot/tutorials/customization-library`: Page lists 8 hreflang alternates but not itself
- `/en/desktop`: Page lists 8 hreflang alternates but not itself
- `/en/discussions`: Page lists 8 hreflang alternates but not itself
- `/en/education`: Page lists 8 hreflang alternates but not itself
- and 124 more (run with --full)

### `html.thin-server-html` (medium, 9, 9 pages)

**Fix:** Render the main content on the server (SSR or static export) so crawlers and AI agents see it without running JavaScript.

**Verify:** Re-crawl: at least 100 words in server HTML, or page is noindexed

- `/en/code-security/how-tos/secure-your-supply-chain`: Only 43 words in 528 KB of server HTML: the content is probably rendered in the browser
- `/en/get-started/git-basics/git-workflows`: Only 39 words in 147 KB of server HTML: the content is probably rendered in the browser
- `/en`: Only 86 words of text in server HTML
- `/en/code-security/how-tos/secure-at-scale`: Only 65 words of text in server HTML
- `/en/code-security/how-tos/secure-your-secrets`: Only 83 words of text in server HTML
- `/en/get-started/git-basics/git-cheatsheet`: Only 79 words of text in server HTML
- `/en/get-started/writing-on-github/working-with-saved-replies/deleting-a-saved-reply`: Only 60 words of text in server HTML
- `/en/get-started/writing-on-github/working-with-saved-replies/editing-a-saved-reply`: Only 86 words of text in server HTML
- `/en/site-policy`: Only 94 words of text in server HTML

### `meta.description.duplicate` (medium, 3, 3 pages)

**Fix:** Write a description specific to this page's content.

**Verify:** Re-crawl: no other indexable page carries the same description

- `/en`: Meta description is shared by 3 indexable pages
- `/en/site-policy/github-terms/github-terms-of-service`: Meta description is shared by 3 indexable pages
- `/en/site-policy/privacy-policies/github-general-privacy-statement`: Meta description is shared by 3 indexable pages

### `og.missing` (low, 149, template: /en/ (148 of 148 pages))

**Fix:** Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL).

**Verify:** Re-crawl: og:title, og:description and og:image all present

- `/en`: Missing og:description
- `/en/account-and-profile`: Missing og:description
- `/en/actions`: Missing og:description
- `/en/apps`: Missing og:description
- `/en/authentication`: Missing og:description
- `/en/billing`: Missing og:description
- `/en/code-security`: Missing og:description
- `/en/code-security/how-tos/find-and-fix-code-vulnerabilities`: Missing og:description
- `/en/code-security/how-tos/maintain-quality-code`: Missing og:description
- `/en/code-security/how-tos/secure-at-scale`: Missing og:description
- `/en/code-security/how-tos/secure-your-secrets`: Missing og:description
- `/en/code-security/how-tos/secure-your-supply-chain`: Missing og:description
- `/en/codespaces`: Missing og:description
- `/en/communities`: Missing og:description
- `/en/contributing`: Missing og:description
- `/en/copilot`: Missing og:description
- `/en/copilot/get-started/plans`: Missing og:description
- `/en/copilot/how-tos/copilot-cli`: Missing og:description
- `/en/copilot/how-tos/use-copilot-agents/cloud-agent`: Missing og:description
- `/en/copilot/tutorials`: Missing og:description
- `/en/copilot/tutorials/copilot-cookbook`: Missing og:description
- `/en/copilot/tutorials/customization-library`: Missing og:description
- `/en/desktop`: Missing og:description
- `/en/discussions`: Missing og:description
- `/en/education`: Missing og:description
- and 124 more (run with --full)

### `images.dimensions-missing` (low, 41, 41 pages)

**Fix:** Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS).

**Verify:** Re-crawl: every <img> has width and height or an aspect-ratio

- `/en/copilot/tutorials/copilot-cookbook`: 3 of 3 images have no width and height, e.g. /assets/images/copilot-landing/improving_code_readability.png
- `/en/copilot/tutorials/customization-library`: 3 of 3 images have no width and height, e.g. /assets/images/copilot-landing/generating_unit_tests.png
- `/en/get-started/accessibility/github-command-palette`: 3 of 3 images have no width and height, e.g. /assets/cb-26061/images/help/command-palette/command-palette-navigation-repo-default.png
- `/en/get-started/accessibility/managing-your-theme-settings`: 1 of 1 images have no width and height, e.g. /assets/cb-49593/images/help/settings/theme-mode-drop-down-menu.png
- `/en/get-started/archiving-your-github-personal-account-and-public-repositories/opting-into-or-out-of-the-github-archive-program-for-your-public-repository`: 1 of 1 images have no width and height, e.g. /assets/cb-28260/images/help/repository/repo-actions-settings.png
- `/en/get-started/exploring-projects-on-github/contributing-to-a-project`: 3 of 3 images have no width and height, e.g. /assets/cb-34352/images/help/repository/fork-button.png
- `/en/get-started/exploring-projects-on-github/contributing-to-open-source`: 2 of 2 images have no width and height, e.g. /assets/cb-13128/images/help/repository/code-button.png
- `/en/get-started/exploring-projects-on-github/following-organizations`: 1 of 1 images have no width and height, e.g. /assets/cb-76394/images/help/profile/user-profile-following.png
- `/en/get-started/exploring-projects-on-github/following-people`: 2 of 2 images have no width and height, e.g. /assets/cb-76394/images/help/profile/user-profile-following.png
- `/en/get-started/exploring-projects-on-github/saving-repositories-with-stars`: 13 of 13 images have no width and height, e.g. /assets/cb-8608/images/help/stars/starring-a-repository.png
- `/en/get-started/exploring-projects-on-github/using-github-copilot-to-explore-projects`: 3 of 3 images have no width and height, e.g. /assets/cb-30980/images/help/copilot/copilot-chat-all-repositories.png
- `/en/get-started/learning-to-code/finding-and-fixing-your-first-code-vulnerability`: 3 of 3 images have no width and height, e.g. /assets/cb-43548/images/help/repository/code-scanning-alert-location-learners.png
- `/en/get-started/learning-to-code/finding-and-fixing-your-first-dependency-vulnerability`: 3 of 3 images have no width and height, e.g. /assets/cb-28712/images/help/dependabot/dependabot-alert-fix-summary.png
- `/en/get-started/learning-to-code/getting-feedback-on-your-code-from-github-copilot`: 1 of 1 images have no width and height, e.g. /assets/cb-80580/images/help/copilot/copilot-gridtoy-change.png
- `/en/get-started/learning-to-code/reusing-other-peoples-code-in-your-projects`: 2 of 2 images have no width and height, e.g. /assets/cb-37670/images/help/copilot/factorial-finder-copilot-button.png
- `/en/get-started/learning-to-code/storing-your-secrets-safely`: 3 of 3 images have no width and height, e.g. /assets/cb-89243/images/help/security/push-protection-example.png
- `/en/get-started/using-git/getting-changes-from-a-remote-repository`: 1 of 1 images have no width and height, e.g. /assets/cb-81898/images/help/repository/remotes-url-global-nav-update.png
- `/en/get-started/using-git/splitting-a-subfolder-out-into-a-new-repository`: 1 of 1 images have no width and height, e.g. /assets/cb-48146/images/help/repository/copy-remote-repository-url-quick-setup.png
- `/en/get-started/using-github-docs/about-versions-of-github-docs`: 3 of 3 images have no width and height, e.g. /assets/cb-34993/images/help/docs/version-picker.png
- `/en/get-started/using-github-docs/using-hover-cards-on-github-docs`: 1 of 1 images have no width and height, e.g. /assets/cb-61524/images/help/docs/hover-card.png
- `/en/get-started/using-github/communicating-on-github`: 5 of 5 images have no width and height, e.g. /assets/cb-411592/images/help/issues/issue-example.png
- `/en/get-started/using-github/hello-world`: 5 of 5 images have no width and height, e.g. /assets/cb-29762/images/help/repository/repo-create-global-nav-update.png
- `/en/get-started/writing-on-github/editing-and-sharing-content-with-gists/creating-gists`: 1 of 1 images have no width and height, e.g. /assets/cb-211224/images/help/gist/gist-visibility-drop-down.png
- `/en/get-started/writing-on-github/editing-and-sharing-content-with-gists/forking-and-cloning-gists`: 2 of 2 images have no width and height, e.g. /assets/cb-510589/images/help/gist/gist-clone-btn.png
- `/en/get-started/writing-on-github/editing-and-sharing-content-with-gists/saving-gists-with-stars`: 2 of 2 images have no width and height, e.g. /assets/cb-5622/images/help/gist/starring-a-gist.png
- and 16 more (run with --full)

### `meta.description.length` (low, 26, 26 pages)

**Fix:** Trim to 155 characters, front-loading the value.

**Verify:** Re-crawl: description is 50 to 160 characters

- `/en/actions`: Meta description is 263 characters
- `/en/copilot/get-started/plans`: Meta description is 41 characters
- `/en/desktop`: Meta description is 336 characters
- `/en/discussions`: Meta description is 284 characters
- `/en/enterprise-cloud@latest/admin/enterprise-onboarding`: Meta description is 239 characters
- `/en/get-started`: Meta description is 182 characters
- `/en/get-started/archiving-your-github-personal-account-and-public-repositories/opting-into-or-out-of-the-github-archive-program-for-your-public-repository`: Meta description is 170 characters
- `/en/get-started/git-basics/set-up-git`: Meta description is 169 characters
- `/en/get-started/learning-about-github/about-github-advanced-security`: Meta description is 184 characters
- `/en/get-started/learning-about-github/githubs-plans`: Meta description is 38 characters
- `/en/get-started/using-git/about-git-rebase`: Meta description is 164 characters
- `/en/get-started/using-git/dealing-with-special-characters-in-branch-and-tag-names`: Meta description is 175 characters
- `/en/get-started/using-git/resolving-merge-conflicts-after-a-git-rebase`: Meta description is 287 characters
- `/en/get-started/using-git/troubleshooting-the-2-gb-push-limit`: Meta description is 46 characters
- `/en/get-started/using-github/allowing-access-to-githubs-services-from-a-restricted-network`: Meta description is 176 characters
- `/en/get-started/using-github/github-flow`: Meta description is 46 characters
- `/en/get-started/writing-on-github/editing-and-sharing-content-with-gists/forking-and-cloning-gists`: Meta description is 190 characters
- `/en/get-started/writing-on-github/working-with-saved-replies/editing-a-saved-reply`: Meta description is 49 characters
- `/en/get-started/writing-on-github/working-with-saved-replies/using-saved-replies`: Meta description is 203 characters
- `/en/github-cli`: Meta description is 197 characters
- `/en/graphql`: Meta description is 185 characters
- `/en/migrations`: Meta description is 164 characters
- `/en/organizations`: Meta description is 161 characters
- `/en/packages`: Meta description is 236 characters
- `/en/sponsors`: Meta description is 262 characters
- and 1 more (run with --full)

### `links.redirected-internal` (low, 13, 13 pages)

**Fix:** Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links.

**Verify:** Re-crawl: internal links on the page resolve with no redirect

By target (37 distinct URLs explain 13 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `/en/free-pro-team@latest/account-and-profile/get-started/account` | 301 | redirect | `/en/account-and-profile/get-started/account` | 1 |
| `/en/free-pro-team@latest/account-and-profile/get-started/profile` | 301 | redirect | `/en/account-and-profile/get-started/profile` | 1 |
| `/en/free-pro-team@latest/account-and-profile/get-started/personal-dashboard-quickstart` | 301 | redirect | `/en/account-and-profile/get-started/personal-dashboard-quickstart` | 1 |
| `/en/free-pro-team@latest/authentication/keeping-your-account-and-data-secure/about-authentication-to-github` | 301 | redirect | `/en/authentication/keeping-your-account-and-data-secure/about-authentication-to-github` | 1 |
| `/en/free-pro-team@latest/authentication/connecting-to-github-with-ssh` | 301 | redirect | `/en/authentication/connecting-to-github-with-ssh` | 1 |
| `/en/free-pro-team@latest/authentication/managing-commit-signature-verification` | 301 | redirect | `/en/authentication/managing-commit-signature-verification` | 1 |
| `/en/free-pro-team@latest/billing/get-started/how-billing-works` | 301 | redirect | `/en/billing/get-started/how-billing-works` | 1 |
| `/en/free-pro-team@latest/billing/get-started/introduction-to-billing` | 301 | redirect | `/en/billing/get-started/introduction-to-billing` | 1 |
| `/en/free-pro-team@latest/billing/get-started/billing-manager-onboard` | 301 | redirect | `/en/billing/get-started/billing-manager-onboard` | 1 |
| `/en/free-pro-team@latest/codespaces/quickstart` | 301 | redirect | `/en/codespaces/quickstart` | 1 |
| `/en/free-pro-team@latest/codespaces/about-codespaces/what-are-codespaces` | 301 | redirect | `/en/codespaces/about-codespaces/what-are-codespaces` | 1 |
| `/en/free-pro-team@latest/codespaces/about-codespaces/understanding-the-codespace-lifecycle` | 301 | redirect | `/en/codespaces/about-codespaces/understanding-the-codespace-lifecycle` | 1 |
| `/en/free-pro-team@latest/discussions/quickstart` | 301 | redirect | `/en/discussions/quickstart` | 1 |
| `/en/free-pro-team@latest/discussions/collaborating-with-your-community-using-discussions/about-discussions` | 301 | redirect | `/en/discussions/collaborating-with-your-community-using-discussions/about-discussions` | 1 |
| `/en/free-pro-team@latest/discussions/guides/best-practices-for-community-conversations-on-github` | 301 | redirect | `/en/discussions/guides/best-practices-for-community-conversations-on-github` | 1 |
| `/en/free-pro-team@latest/get-started/start-your-journey` | 301 | redirect | `/en/get-started/start-your-journey` | 1 |
| `/en/free-pro-team@latest/get-started/learning-to-code` | 301 | redirect | `/en/get-started/learning-to-code` | 1 |
| `/en/free-pro-team@latest/get-started/git-basics/set-up-git` | 301 | redirect | `/en/get-started/git-basics/set-up-git` | 1 |
| `/en/free-pro-team@latest/integrations/concepts/about-integrations` | 301 | redirect | `/en/integrations/concepts/about-integrations` | 1 |
| `/en/free-pro-team@latest/integrations/how-tos/slack/integrate-github-with-slack` | 301 | redirect | `/en/integrations/how-tos/slack/integrate-github-with-slack` | 1 |
| `/en/free-pro-team@latest/integrations/how-tos/teams/integrate-github-with-teams` | 301 | redirect | `/en/integrations/how-tos/teams/integrate-github-with-teams` | 1 |
| `/en/free-pro-team@latest/migrations/overview/planning-your-migration-to-github` | 301 | redirect | `/en/migrations/overview/planning-your-migration-to-github` | 1 |
| `/en/free-pro-team@latest/migrations/overview/about-githubs-migration-tooling` | 301 | redirect | `/en/migrations/overview/about-githubs-migration-tooling` | 1 |
| `/en/free-pro-team@latest/migrations/overview/migration-paths-to-github` | 301 | redirect | `/en/migrations/overview/migration-paths-to-github` | 1 |
| `/en/free-pro-team@latest/pull-requests/get-started/about-pull-requests` | 301 | redirect | `/en/pull-requests/get-started/about-pull-requests` | 1 |
| and 12 more | | | | |

- `/en/account-and-profile`: 3 internal links go through a redirect, e.g. https://docs.github.com/en/free-pro-team@latest/account-and-profile/get-started/account -> https://docs.github.com/en/account-and-profile/get-started/account
- `/en/authentication`: 3 internal links go through a redirect, e.g. https://docs.github.com/en/free-pro-team@latest/authentication/keeping-your-account-and-data-secure/about-authentication-to-github -> https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-authentication-to-github
- `/en/billing`: 3 internal links go through a redirect, e.g. https://docs.github.com/en/free-pro-team@latest/billing/get-started/how-billing-works -> https://docs.github.com/en/billing/get-started/how-billing-works
- `/en/codespaces`: 3 internal links go through a redirect, e.g. https://docs.github.com/en/free-pro-team@latest/codespaces/quickstart -> https://docs.github.com/en/codespaces/quickstart
- `/en/discussions`: 3 internal links go through a redirect, e.g. https://docs.github.com/en/free-pro-team@latest/discussions/quickstart -> https://docs.github.com/en/discussions/quickstart
- `/en/get-started`: 3 internal links go through a redirect, e.g. https://docs.github.com/en/free-pro-team@latest/get-started/start-your-journey -> https://docs.github.com/en/get-started/start-your-journey
- `/en/integrations`: 3 internal links go through a redirect, e.g. https://docs.github.com/en/free-pro-team@latest/integrations/concepts/about-integrations -> https://docs.github.com/en/integrations/concepts/about-integrations
- `/en/migrations`: 3 internal links go through a redirect, e.g. https://docs.github.com/en/free-pro-team@latest/migrations/overview/planning-your-migration-to-github -> https://docs.github.com/en/migrations/overview/planning-your-migration-to-github
- `/en/pull-requests`: 3 internal links go through a redirect, e.g. https://docs.github.com/en/free-pro-team@latest/pull-requests/get-started/about-pull-requests -> https://docs.github.com/en/pull-requests/get-started/about-pull-requests
- `/en/repositories`: 3 internal links go through a redirect, e.g. https://docs.github.com/en/free-pro-team@latest/repositories/creating-and-managing-repositories/quickstart-for-repositories -> https://docs.github.com/en/repositories/creating-and-managing-repositories/quickstart-for-repositories
- `/en/site-policy`: 3 internal links go through a redirect, e.g. https://docs.github.com/en/free-pro-team@latest/site-policy/github-terms/github-terms-of-service -> https://docs.github.com/en/site-policy/github-terms/github-terms-of-service
- `/en/site-policy/privacy-policies/github-general-privacy-statement`: 1 internal link go through a redirect, e.g. https://docs.github.com/ -> https://docs.github.com/en
- `/en/subscriptions-and-notifications`: 3 internal links go through a redirect, e.g. https://docs.github.com/en/free-pro-team@latest/subscriptions-and-notifications/concepts/about-notifications -> https://docs.github.com/en/subscriptions-and-notifications/concepts/about-notifications

### `title.length` (low, 2, 2 pages)

**Fix:** Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news.

**Verify:** Re-crawl: title is 10 to 70 characters

- `/en/get-started/archiving-your-github-personal-account-and-public-repositories/opting-into-or-out-of-the-github-archive-program-for-your-public-repository`: Title is 89 characters: "Opting into or out of the GitHub Archive Program for your public repository - GitHub Docs"
- `/en/get-started/using-github/allowing-access-to-githubs-services-from-a-restricted-network`: Title is 76 characters: "Allowing access to GitHub's services from a restricted network - GitHub Docs"

### `robots.no-sitemap-directive` (low, 1, 1 page)

**Fix:** Append "Sitemap: https://docs.github.com/sitemap.xml" to robots.txt.

**Verify:** Re-crawl: robots.txt contains a Sitemap: line pointing at a valid sitemap

- `/robots.txt`: robots.txt has no Sitemap: line
