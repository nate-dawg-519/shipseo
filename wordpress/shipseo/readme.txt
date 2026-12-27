=== ShipSEO ===
Contributors: natedawg519
Tags: seo, small business, site audit, alt text, local seo
Requires at least: 6.3
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Finds what stops customers finding your site in Google and AI search, explains it in plain English and helps you fix it. Free, no account.

== Description ==

ShipSEO is for people who run a business, not a website. Press one button and it opens your pages the way Google does, then gives you a short list of what is holding them back, with the most important first.

**Fix common problems without leaving the page**

* Let Google in, if your site was left hidden after it was built
* Write titles and descriptions for Google, with a suggestion taken from your own words
* Describe your pictures
* Tell Google your business name, phone, address and opening hours
* Make links to your site look good on Facebook, WhatsApp and LinkedIn
* Clear out the "Hello world!" and "Sample Page" examples

After each fix ShipSEO opens the page again to check the problem has really gone. Every change is listed, and you can undo it.

**It also looks for**

* Broken links between your pages, and pages that do not load
* Several pages sharing one title or description
* Phone numbers people cannot tap to call
* Missing headings, very short pages and placeholder text
* Rules that block Google, or AI assistants such as ChatGPT, from reading your site
* A missing sitemap, and a site that is not using https

For anything it cannot fix for you, it gives you the steps, or a list you can copy and send to whoever looks after your site.

**Works with your SEO plugin**

If you use Yoast SEO, Rank Math or SEOPress, ShipSEO saves titles and descriptions into that plugin, so nothing is stored twice. With All in One SEO, The SEO Framework, Slim SEO and Squirrly SEO it finds the problems and you make the change there. You do not need an SEO plugin to use ShipSEO.

**Private and free**

Your pages are checked on your own website. ShipSEO does not send your pages, your details or any usage data anywhere, and needs no account. There is no paid version.

ShipSEO is open source. The code, and a command line version for developers, are at [github.com/nate-dawg-519/shipseo](https://github.com/nate-dawg-519/shipseo).

== Installation ==

1. In your dashboard go to Plugins > Add New, search for ShipSEO, then install and activate it.
2. Choose ShipSEO in the menu on the left.
3. Press "Check my site".

== Frequently Asked Questions ==

= Will it get me to number one in Google? =

No honest tool can promise that. ShipSEO removes the things that hold a site back. What you write and what customers say about you matter too.

= Will it change my site without asking? =

No. A check only reads your pages. Something changes only when you press a button to fix it, and "Changes you have made" lets you undo it.

= Do I need an SEO plugin as well? =

No. If you have one, ShipSEO works alongside it. If you add one later, that plugin takes over your titles and descriptions, so copy across any you wrote in ShipSEO.

= It says my site cannot open its own pages. What does that mean? =

ShipSEO works by having your website visit itself. Some hosts and security plugins block that. Tools > Site Health usually shows the same thing as a "loopback request" problem, and your host can fix it.

= I fixed something but it says the page still shows the old version. =

A caching plugin or your host is probably showing a saved copy. Clear the cache and check again.

= How many pages does it check? =

Up to 200, starting with your home page, then your other pages, then posts and products, most recently changed first. Developers can change the number with the `shipseo_max_pages` filter.

= What happens if I delete ShipSEO? =

Titles and descriptions saved into your SEO plugin stay, and so do picture descriptions. Anything ShipSEO was adding to your pages itself (business details, sharing details, and titles and descriptions when you have no SEO plugin) is removed.

== Screenshots ==

1. The list after a check, with the most important first.
2. Telling Google your business details.
3. Every change is listed and can be undone.

== Changelog ==

= 1.0.0 =
* First version.
