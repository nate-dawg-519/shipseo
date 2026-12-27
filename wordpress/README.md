# ShipSEO for WordPress

A free plugin that checks a WordPress site from its own dashboard, explains the problems in plain English and fixes the common ones. The plugin itself is in [`shipseo/`](shipseo/); everything else here is for people working on it.

It is not in the WordPress plugin directory yet.

[`directory/`](directory/) holds the icon, banner and screenshots for its page there. They go in the directory's own `assets` folder, not in the zip. Leave the page's Live Preview off: WordPress Playground does not let a site open its own pages.

## Try it

Run `wordpress/build.sh` to make `shipseo.zip`, then in WordPress go to Plugins > Add New > Upload Plugin. It needs WordPress 6.3 and PHP 7.4 or later.

## How it works

- WordPress opens its own pages, signed out, and reads the HTML. Every request goes to the same website. Nothing uses the hosted ShipSEO checker or any other service, so it costs nothing to run however many people install it.
- `class-shipseo-reader.php`, `class-shipseo-robots.php` and `class-shipseo-checks.php` hold the checks and use no WordPress functions. Check ids and thresholds match the command line tool in [`src/checks`](../src/checks). Change them in both places.
- Fixing and verifying are two requests. Yoast SEO and most caching plugins finish their work as the first request ends, so the page has to be opened again after that.
- Titles and descriptions go into the fields of Yoast SEO, Rank Math or SEOPress when one is active. Without an SEO plugin, ShipSEO stores them and adds them to the page.
- Every fix records what was there before. Undo refuses when the value has changed since.

## Tests

```bash
php wordpress/tests/run.php                                                    # the checks, no WordPress needed
wordpress/tests/integration/run.sh "wordpress-seo woocommerce" "Yoast SEO"     # a real site, needs Docker
```

The second one builds a throwaway WordPress on Apache with the real plugins from WordPress.org, runs a check, applies every fix, looks at what a signed out visitor is sent and undoes it all. GitHub runs it for each pairing in [`wordpress.yml`](../.github/workflows/wordpress.yml).

What it cannot show is how a commercial host's firewall, page cache or limits treat a site that opens its own pages, so try a release on live hosting too.

Before a release, also run WordPress's own [Plugin Check](https://wordpress.org/plugins/plugin-check/) on the folder.

## Licence

The plugin is GPL-2.0-or-later, the licence WordPress uses and its directory recommends. The rest of this repository stays Apache-2.0. The name and logo follow [TRADEMARKS.md](../TRADEMARKS.md).
