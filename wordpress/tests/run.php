<?php
/**
 * Tests for the parts of the plugin that need no WordPress: reading HTML, robots.txt and the checks.
 * Run with: php wordpress/tests/run.php
 */

define( 'ABSPATH', __DIR__ );
foreach ( array( 'reader', 'robots', 'checks' ) as $name ) {
	require __DIR__ . "/../shipseo/includes/class-shipseo-$name.php";
}

$failed = 0;
$passed = 0;
function same( $what, $want, $got ) {
	global $failed, $passed;
	if ( $want === $got ) {
		++$passed;
		return;
	}
	++$failed;
	echo "FAIL $what\n  want ", var_export( $want, true ), "\n  got  ", var_export( $got, true ), "\n";
}

$url  = 'https://www.example.com/services/roofing/';
$html = '<!DOCTYPE html><html lang="en-GB"><head><title>Roofing &amp; repairs | Smith’s</title>
<META NAME="Description" content="Café roofs from £50"><meta name="viewport" content="width=device-width">
<meta name="robots" content="max-image-preview:large"><link rel="canonical" href="' . $url . '">
<meta property="og:title" content="Roofing">
<script type="application/ld+json">{"@graph":[{"@type":["Organization","RoofingContractor"]},{"@type":"schema:WebSite"}]}</script>
<script type="application/ld+json">{broken</script></head>
<body><header><a href="tel:+10000000000">Call</a></header><main><h1>Roofing in <em>Leeds</em></h1>
<p>Short.</p><p>We repair and replace roofs across Leeds, from a slipped tile to a whole new roof.</p>
<a href="../about/">About</a><a href="https://example.com/contact#map">Contact</a><a href="//other.com/x">Out</a><a href="mailto:a@b.c">Mail</a><a href="?x=1">Q</a>
<img src="/a.jpg"><img src="/b.jpg" alt=""><img class="wp-image-7" src="/c.jpg" alt=""><img class="wp-image-8" src="/d.jpg" alt="A roof"><img src="/e.jpg" role="presentation">
<script>var phone = "0113 999 9999"</script></main><footer><p>Leeds</p><p>LS1 4AP</p><span>0113 496 0000</span></footer></body></html>';
$p = ShipSEO_Reader::read( $html, $url );
same( 'title', 'Roofing & repairs | Smith’s', $p['title'] );
same( 'description, any case, UTF-8', 'Café roofs from £50', $p['description'] );
same( 'lang', 'en-GB', $p['lang'] );
same( 'viewport', true, $p['viewport'] );
same( 'canonical', $url, $p['canonical'] );
same( 'h1', array( 'Roofing in Leeds' ), $p['h1s'] );
same( 'schema types', array( 'Organization', 'RoofingContractor', 'WebSite' ), $p['schema'] );
same( 'broken schema', 1, $p['schema_bad'] );
same( 'placeholder tel link is not tappable', false, $p['tel'] );
same( 'phone from visible text only', array( '0113 496 0000' ), $p['phones'] );
same( 'postcode next to another element', array( 'LS1 4AP' ), $p['postcodes'] );
same( 'links', array( 'https://www.example.com/services/about/', 'https://example.com/contact', $url . '?x=1' ), $p['links'] );
same( 'images', array( array( 'https://www.example.com/a.jpg', 0, true ), array( 'https://www.example.com/c.jpg', 7, false ) ), array_map( 'array_values', $p['images'] ) );
same( 'lead', 'We repair and replace roofs across Leeds, from a slipped tile to a whole new roof.', $p['lead'] );
same( 'Windows-1252 page', 'Café', ShipSEO_Reader::read( "<html><head><meta charset=\"windows-1252\"><title>Caf\xe9</title></head></html>", $url )['title'] );
same( 'empty page', 0, ShipSEO_Reader::read( '<html></html>', $url )['words'] );
same( 'port matters', false, ShipSEO_Reader::same_site( 'http://localhost:1/', 'http://localhost:2/' ) );
same( 'dot dot past the root', 'https://a.b/x', ShipSEO_Reader::absolute( '../../../x', 'https://a.b/c/' ) );

$robots = "User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php\n\nUser-agent: GPTBot\nUser-agent: OAI-SearchBot\nDisallow: /\n\nSitemap: https://a.b/s.xml";
same( 'robots open', true, ShipSEO_Robots::allowed( $robots, '/', 'googlebot' ) );
same( 'robots folder', false, ShipSEO_Robots::allowed( $robots, '/wp-admin/x', 'googlebot' ) );
same( 'robots longest wins', true, ShipSEO_Robots::allowed( $robots, '/wp-admin/admin-ajax.php', 'googlebot' ) );
same( 'robots AI', array( 'ChatGPT' ), ShipSEO_Robots::blocked_ai( $robots ) );
same( 'robots all blocked', false, ShipSEO_Robots::allowed( "User-agent: *\nDisallow: /", '/', 'googlebot' ) );
same( 'robots empty disallow', true, ShipSEO_Robots::allowed( "User-agent: *\nDisallow:", '/', 'googlebot' ) );
same( 'robots end anchor', true, ShipSEO_Robots::allowed( "User-agent: *\nDisallow: /*.pdf$", '/a.pdf?x', 'googlebot' ) );
same( 'robots own group replaces *', true, ShipSEO_Robots::allowed( "User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nAllow: /", '/', 'googlebot' ) );
same( 'robots sitemap', array( 'https://a.b/s.xml' ), ShipSEO_Robots::sitemaps( $robots ) );

function page( $over = array() ) {
	$words = str_repeat( 'word ', 150 );
	$page  = ShipSEO_Reader::read( '<html lang="en"><head><meta name="viewport" content="x"></head><body><h1>Hi</h1><p>' . $words . '</p></body></html>', 'https://a.b/' );
	return $over + array(
		'title'       => 'A perfectly good title here',
		'description' => 'A perfectly good description that is long enough to be useful to people.',
		'og'          => array( 'title' => 'x', 'description' => 'x', 'image' => 'x' ),
		'schema'      => array( 'Plumber' ),
		'url' => 'https://a.b/', 'status' => 200, 'post_id' => 1, 'home' => false, 'header_robots' => '', 'starter' => false,
	) + $page;
}
$site = array( 'hidden' => false, 'path' => '/', 'https' => true, 'plain_links' => false, 'robots' => '', 'sitemap' => true, 'broken' => array() );
$home = page( array( 'home' => true ) );
$ids  = function ( $site, $pages ) {
	$ids = array_keys( ShipSEO_Checks::run( $site, $pages ) );
	sort( $ids );
	return $ids;
};
$two  = page( array( 'title' => 'Another good title here', 'description' => 'Another perfectly good description that is long enough to be useful.' ) );
same( 'good site is silent', array(), $ids( $site, array( $home, $two ) ) );
same( 'duplicates', array( 'meta.description.duplicate', 'title.duplicate' ), $ids( $site, array( $home, page() ) ) );
same( 'hidden site, once', array( 'robots.site-hidden' ), $ids( array( 'hidden' => true, 'sitemap' => false ) + $site, array( array( 'robots' => 'noindex' ) + $home, array( 'robots' => 'noindex' ) + $two ) ) );
same( 'hidden page skips text checks', array( 'robots.page-hidden' ), $ids( $site, array( $home, page( array( 'robots' => 'noindex', 'title' => '' ) ) ) ) );
same( 'noindex header on home', array( 'robots.site-blocked' ), $ids( $site, array( array( 'header_robots' => 'none' ) + $home ) ) );
same( 'robots.txt blocks Google and AI', array( 'ai.bots-blocked', 'robots.site-blocked' ), $ids( array( 'robots' => "User-agent: *\nDisallow: /" ) + $site, array( $home ) ) );
same( 'missing text', array( 'meta.description.missing', 'title.missing' ), $ids( $site, array( $home, page( array( 'title' => '', 'description' => '' ) ) ) ) );
same( 'generic title', array( 'title.generic' ), $ids( $site, array( $home, page( array( 'title' => 'Home', 'description' => $two['description'] ) ) ) ) );
same( 'lengths count characters', array(), $ids( $site, array( array( 'title' => str_repeat( 'é', 70 ) ) + $home ) ) );
same( 'one phone, no link', array( 'local.phone-not-tappable' ), $ids( $site, array( array( 'phones' => array( '0113 496 0000' ) ) + $home ) ) );
same( 'phone linked on another page', array(), $ids( $site, array( array( 'phones' => array( '0113 496 0000' ) ) + $home, array( 'tel' => true ) + $two ) ) );
$quote = array( 'phones' => array( '0113 496 0001' ), 'postcodes' => array( 'LS1 4AP' ) );
$guide = array( 'url' => 'https://a.b/guides/choosing-a-roofer/' ) + $quote + $two;
$third = page( array( 'title' => 'A third good title here', 'description' => 'A third perfectly good description that is long enough to be useful.' ) );
same( 'a number quoted in an article is not the business\'s own', array(), $ids( $site, array( $home, $guide, $third ) ) );
same( 'nor is it offered in the business form', null, ShipSEO_Checks::own_detail( array( $home, $guide, $third ), 'phones' ) );
same( 'a number on the contact page is', array( 1, '0113 496 0001' ), ShipSEO_Checks::own_detail( array( $home, array( 'url' => 'https://a.b/contact-us/' ) + $guide, $third ), 'phones' ) );
same( 'so is one in the footer of most pages', array( 1, 'LS1 4AP' ), ShipSEO_Checks::own_detail( array( $home, $guide, $quote + $third ), 'postcodes' ) );
same( 'WebSite alone says nothing about the business', array( 'schema.home-missing-org' ), $ids( $site, array( array( 'schema' => array( 'WebSite', 'WebPage' ) ) + $home ) ) );
$image = array( 'src' => 'https://a.b/a.jpg', 'id' => 5, 'missing' => false );
$both  = ShipSEO_Checks::run( $site, array( array( 'images' => array( $image ) ) + $home, array( 'images' => array( $image ) ) + $two ) );
same( 'one picture on two pages is one job', 1, count( $both['images.alt-empty'] ) );
same( 'starter page is one job, not five', array( 'content.leftover-template' ), $ids( $site, array( $home, page( array( 'starter' => true, 'title' => '', 'description' => '' ) ) ) ) );
same( 'error page', array( 'http.not-200' ), $ids( $site, array( $home, page( array( 'status' => 500 ) ) ) ) );

same( 'a free host checking for a browser', 'security', ShipSEO_Reader::stand_in( '<html><body><script type="text/javascript" src="/aes.js" ></script><script>document.cookie="__test="+toHex(c);</script></body></html>' ) );
same( 'SiteGround checking for a browser', 'security', ShipSEO_Reader::stand_in( '<html><head><meta http-equiv="refresh" content="0;/.well-known/sgcaptcha/?r=%2F"></head></html>' ) );
same( 'a shop that is not open yet', 'coming-soon', ShipSEO_Reader::stand_in( "<head><meta name='woo-coming-soon-page' content='yes'></head>" ) );
same( 'a real page', '', ShipSEO_Reader::stand_in( $html ) );

// The same cases as the command line tool's 1.4.1.
$two_groups = "User-agent: *\nContent-Signal: search=yes\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /private/\n";
same( 'every group for a crawler counts, not only the first', false, ShipSEO_Robots::allowed( $two_groups, '/private/x', 'googlebot' ) );
same( 'and the rest stays open', true, ShipSEO_Robots::allowed( $two_groups, '/x', 'googlebot' ) );
$odd = ShipSEO_Reader::read( '<body><p>Call <b>0113</b> 496 0000</p><p>Or 0114 496 0000</p><a href="tel:0800 50% off">Offer</a></body>', 'https://a.b/' );
same( 'numbers are read in page order', array( '0113 496 0000', '0114 496 0000' ), $odd['phones'] );
same( 'an odd tel: link is not a number', false, $odd['tel'] );
$slow  = microtime( true );
ShipSEO_Robots::allowed( "User-agent: *\nDisallow: /" . str_repeat( '*a', 60 ) . 'b', '/' . str_repeat( 'a', 2000 ), 'googlebot' );
same( 'a hostile robots.txt pattern does not hang the check', true, microtime( true ) - $slow < 1 );

echo "$passed passed, $failed failed\n";
exit( $failed ? 1 : 0 );
