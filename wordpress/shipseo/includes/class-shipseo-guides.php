<?php
/**
 * What each problem means, in plain English, and how to put it right by hand in WordPress.
 *
 * @package ShipSEO
 */

defined( 'ABSPATH' ) || exit;

/** Words shown in the report. */
class ShipSEO_Guides {

	/**
	 * Every check: title, why it matters, steps, and the line shown when it passes.
	 *
	 * @return array[]
	 */
	public static function all() {
		$seo_steps = self::seo_steps();
		$ask       = __( 'This usually comes from your theme. Send this page to whoever built or looks after your site, or to the theme\'s support.', 'shipseo' );

		return array(
			'robots.site-hidden'         => array(
				'title' => __( 'Your whole site is hidden from Google', 'shipseo' ),
				'why'   => __( 'WordPress is telling search engines to stay away. This is often left on from when the site was being built. Nothing else on this list matters as much.', 'shipseo' ),
				'steps' => array( __( 'Go to Settings > Reading, untick "Discourage search engines from indexing this site" and save.', 'shipseo' ) ),
				'pass'  => __( 'WordPress lets search engines in', 'shipseo' ),
			),
			'robots.site-blocked'        => array(
				'title' => __( 'Google is told not to show your home page', 'shipseo' ),
				'why'   => __( 'Your site cannot appear properly in Google until this is fixed.', 'shipseo' ),
				'steps' => array(
					__( 'If robots.txt is the cause, open your SEO plugin\'s robots.txt editor, or the robots.txt file on your hosting, and remove the line "Disallow: /".', 'shipseo' ),
					__( 'If the home page says noindex, edit your home page, open your SEO plugin\'s Advanced section and allow search engines to show it.', 'shipseo' ),
				),
				'pass'  => __( 'Google is allowed to read your home page', 'shipseo' ),
			),
			'http.not-secure'            => array(
				'title' => __( 'Your site is not using a secure address (https)', 'shipseo' ),
				'why'   => __( 'Browsers show visitors a "Not secure" warning, and Google prefers secure sites.', 'shipseo' ),
				'steps' => array(
					__( 'Ask your web host to switch on a free SSL certificate. Most do it in one click.', 'shipseo' ),
					__( 'Then go to Tools > Site Health, where WordPress offers to move your site to https.', 'shipseo' ),
				),
				'pass'  => __( 'Your site uses a secure https address', 'shipseo' ),
			),
			'http.not-200'               => array(
				'title' => __( 'Some pages do not load', 'shipseo' ),
				'why'   => __( 'Pages that show an error lose their place in Google, and visitors hit a dead end.', 'shipseo' ),
				'steps' => array(
					__( 'Open each page below to see what visitors see.', 'shipseo' ),
					__( 'If you see an error, a plugin or your theme is usually the cause. Send the address to your web host or developer.', 'shipseo' ),
				),
				'pass'  => __( 'Every page checked loads', 'shipseo' ),
			),
			'links.broken-internal'      => array(
				'title' => __( 'Some links on your site go nowhere', 'shipseo' ),
				'why'   => __( 'Visitors who click these see an error, and Google follows them to a dead end.', 'shipseo' ),
				'steps' => array( __( 'Edit the page named under each link and point the link at a page that exists, or remove it. If the same link is on many pages, look in your menu or footer.', 'shipseo' ) ),
				'pass'  => __( 'No broken links between your pages', 'shipseo' ),
			),
			'title.missing'              => array(
				'title' => __( 'Pages have no title for Google', 'shipseo' ),
				'why'   => __( 'The title is the link people click in Google. Without one, Google makes one up, often badly.', 'shipseo' ),
				'steps' => $seo_steps,
				'pass'  => __( 'Every page has a title', 'shipseo' ),
			),
			'title.duplicate'            => array(
				'title' => __( 'Several pages share the same title', 'shipseo' ),
				'why'   => __( 'Google cannot tell the pages apart, so it may show the wrong one or neither.', 'shipseo' ),
				'steps' => $seo_steps,
				'pass'  => __( 'Every page has its own title', 'shipseo' ),
			),
			'title.generic'              => array(
				'title' => __( 'Some titles are placeholders like "Home"', 'shipseo' ),
				'why'   => __( 'A title like "Home" tells people nothing, so fewer click. Say what you do and where: "Emergency plumber in Leeds | Smith Plumbing".', 'shipseo' ),
				'steps' => $seo_steps,
				'pass'  => __( 'No placeholder titles', 'shipseo' ),
			),
			'title.length'               => array(
				'title' => __( 'Some titles are too long or too short', 'shipseo' ),
				'why'   => __( 'Google cuts off long titles after about 60 characters and often rewrites very short ones.', 'shipseo' ),
				'steps' => $seo_steps,
				'pass'  => __( 'Titles are a good length', 'shipseo' ),
			),
			'meta.description.missing'   => array(
				'title' => __( 'Pages have no description for Google', 'shipseo' ),
				'why'   => __( 'The description is the grey text under your link in Google. A good one gets more clicks. One or two sentences: what the page offers and why someone should choose you.', 'shipseo' ),
				'steps' => $seo_steps,
				'pass'  => __( 'Every page has a description', 'shipseo' ),
			),
			'meta.description.duplicate' => array(
				'title' => __( 'Several pages share the same description', 'shipseo' ),
				'why'   => __( 'Copies look like the same page to Google and to people choosing what to click.', 'shipseo' ),
				'steps' => $seo_steps,
				'pass'  => __( 'Every page has its own description', 'shipseo' ),
			),
			'meta.description.length'    => array(
				'title' => __( 'Some descriptions are too long or too short', 'shipseo' ),
				'why'   => __( 'Google cuts long ones off mid-sentence and often ignores very short ones. Aim for 120 to 155 characters.', 'shipseo' ),
				'steps' => $seo_steps,
				'pass'  => __( 'Descriptions are a good length', 'shipseo' ),
			),
			'schema.home-missing-org'    => array(
				'title' => __( 'Google is not told who runs this site', 'shipseo' ),
				'why'   => __( 'A few hidden details (your name, phone, address and hours) help Google and AI assistants describe your business correctly.', 'shipseo' ),
				'steps' => array( __( 'If you use Yoast SEO, go to Settings > Site representation. In Rank Math, go to Titles & Meta > Local SEO. Fill in your business details there and save.', 'shipseo' ) ),
				'pass'  => __( 'Your home page tells Google who you are', 'shipseo' ),
			),
			'local.phone-not-tappable'   => array(
				'title' => __( 'People on phones cannot tap your number to call you', 'shipseo' ),
				'why'   => __( 'Most local customers find you on a phone. A number they have to copy by hand loses calls.', 'shipseo' ),
				'steps' => array( __( 'Highlight the number in the editor, click the link button and type tel: followed by your number with no spaces, for example tel:01130000000. Do the same in your header and footer.', 'shipseo' ) ),
				'pass'  => __( 'Your phone number can be tapped to call, or no number was found', 'shipseo' ),
			),
			'images.alt-missing'         => array(
				'title' => __( 'Pictures have no description', 'shipseo' ),
				'why'   => __( 'People who cannot see your pictures hear the description instead, and Google uses it to understand them. Say what is in the picture in a few words.', 'shipseo' ),
				'steps' => array( __( 'Edit the page, click the picture and fill in "Alternative text" on the right.', 'shipseo' ) ),
				'pass'  => __( 'No pictures are missing their description tag', 'shipseo' ),
			),
			'images.alt-empty'           => array(
				'title' => __( 'Pictures in your pages have an empty description', 'shipseo' ),
				'why'   => __( 'Describe the pictures that show something useful, such as your work, products or team. Leave the ones that are only decoration.', 'shipseo' ),
				'steps' => array( __( 'Edit the page, click the picture and fill in "Alternative text" on the right.', 'shipseo' ) ),
				'pass'  => __( 'Pictures in your pages have descriptions', 'shipseo' ),
			),
			'content.leftover-template'  => array(
				'title' => __( 'Your site still has starter pages or placeholder text', 'shipseo' ),
				'why'   => __( 'Pages like "Hello world!" or "Sample Page" look unfinished to customers, and Google may show them.', 'shipseo' ),
				'steps' => array( __( 'Move starter pages you do not use to the Bin, and replace any placeholder text such as "lorem ipsum".', 'shipseo' ) ),
				'pass'  => __( 'No starter pages or placeholder text', 'shipseo' ),
			),
			'h1.missing'                 => array(
				'title' => __( 'Pages have no main heading', 'shipseo' ),
				'why'   => __( 'The main heading tells Google and screen readers what the page is about.', 'shipseo' ),
				'steps' => array( __( 'Edit the page, click the heading that names the page and set its level to H1. If there is no heading, add one.', 'shipseo' ) ),
				'pass'  => __( 'Every page has a main heading', 'shipseo' ),
			),
			'h1.multiple'                => array(
				'title' => __( 'Pages have more than one main heading', 'shipseo' ),
				'why'   => __( 'Several main headings blur what the page is about. This is a small thing.', 'shipseo' ),
				'steps' => array( __( 'Most themes already show the page title as the main heading. Edit the page and change any other H1 headings to H2.', 'shipseo' ) ),
				'pass'  => __( 'No page has competing main headings', 'shipseo' ),
			),
			'sitemap.missing'            => array(
				'title' => __( 'No sitemap was found', 'shipseo' ),
				'why'   => __( 'A sitemap is the list of your pages that helps Google find them all, especially new ones.', 'shipseo' ),
				'steps' => array( __( 'WordPress normally makes one for you. If you use an SEO plugin, check that its sitemap setting is switched on.', 'shipseo' ) ),
				'pass'  => __( 'You have a sitemap', 'shipseo' ),
			),
			'links.plain-addresses'      => array(
				'title' => __( 'Your page addresses are just numbers', 'shipseo' ),
				'why'   => __( 'An address like /?p=123 tells nobody what the page is. /our-services/ does.', 'shipseo' ),
				'steps' => array( __( 'Go to Settings > Permalinks, choose "Post name" and save. WordPress sends visitors from the old addresses to the new ones.', 'shipseo' ) ),
				'pass'  => __( 'Page addresses use words', 'shipseo' ),
			),
			'ai.bots-blocked'            => array(
				'title' => __( 'Some AI assistants are blocked from your site', 'shipseo' ),
				'why'   => __( 'People increasingly ask ChatGPT and similar tools for recommendations. If they cannot read your site, they cannot recommend you. Blocking them is your choice, so only change this if you want to be found there.', 'shipseo' ),
				'steps' => array( __( 'Look for an "AI bots" or robots.txt setting in your SEO or security plugin and allow the assistants listed.', 'shipseo' ) ),
				'pass'  => __( 'AI assistants can read your site', 'shipseo' ),
			),
			'og.missing'                 => array(
				'title' => __( 'Links to your site look plain when shared', 'shipseo' ),
				'why'   => __( 'When someone shares your page on Facebook, WhatsApp or LinkedIn, these details decide the picture and text people see.', 'shipseo' ),
				'steps' => array( __( 'Set a featured image on each page. If you use an SEO plugin, check that its social sharing setting is switched on.', 'shipseo' ) ),
				'pass'  => __( 'Shared links show a picture and text', 'shipseo' ),
			),
			'html.thin-server-html'      => array(
				'title' => __( 'Some pages have very little text', 'shipseo' ),
				'why'   => __( 'That is fine for a contact page, a menu or a list of links. If you want people to find the page on Google, a few more useful sentences help.', 'shipseo' ),
				'steps' => array( __( 'Leave a page alone if it does its job as it is. Otherwise add a few useful sentences: what it is, who it is for, and answers to what people ask about it. Do not hide a page from Google just because it is short.', 'shipseo' ) ),
				'pass'  => __( 'Pages have enough text for Google to understand', 'shipseo' ),
			),
			'robots.page-hidden'         => array(
				'title' => __( 'Some pages are hidden from Google', 'shipseo' ),
				'why'   => __( 'That is right for basket, thank you and members pages. Check nothing here is a page you want customers to find.', 'shipseo' ),
				'steps' => array( __( 'To show a page, edit it, open your SEO plugin\'s Advanced section and allow search engines to show it in results.', 'shipseo' ) ),
				'pass'  => __( 'No pages are hidden from Google', 'shipseo' ),
			),
			'schema.invalid-json'        => array(
				'title' => __( 'Hidden details for Google are broken', 'shipseo' ),
				'why'   => __( 'Google ignores structured data it cannot read.', 'shipseo' ),
				'steps' => array( $ask ),
				'pass'  => __( 'Hidden details for Google can be read', 'shipseo' ),
			),
			'html.viewport-missing'      => array(
				'title' => __( 'Pages are not set up for phones', 'shipseo' ),
				'why'   => __( 'Without this setting your pages look tiny on a phone, and Google judges your site by its phone version.', 'shipseo' ),
				'steps' => array( $ask ),
				'pass'  => __( 'Pages are set up for phones', 'shipseo' ),
			),
			'html.lang-missing'          => array(
				'title' => __( 'Pages do not say what language they are in', 'shipseo' ),
				'why'   => __( 'Browsers and screen readers use this to translate and read your page aloud correctly.', 'shipseo' ),
				'steps' => array( $ask ),
				'pass'  => __( 'Pages say what language they are in', 'shipseo' ),
			),
		);
	}

	/**
	 * How to set a title or description by hand, named for the SEO plugin in use.
	 *
	 * @return string[]
	 */
	private static function seo_steps() {
		$plugin = ShipSEO_Seo_Fields::plugin_name();
		if ( $plugin ) {
			return array(
				/* translators: %s: name of an SEO plugin. */
				sprintf( __( 'Edit the page, find the %s box and fill in the title and description, then save.', 'shipseo' ), $plugin ),
			);
		}
		return array( __( 'Type the text below and save. ShipSEO adds it to the page for you.', 'shipseo' ) );
	}
}
