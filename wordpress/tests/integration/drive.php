<?php
/**
 * Uses the plugin on a running site the way the screen in the dashboard does: over HTTP, one request at a time.
 * Every fix is judged by what a signed out visitor is then sent, not by what the plugin says.
 *
 * Usage: php drive.php http://localhost seed.json ["Yoast SEO"]
 */

$base   = rtrim( $argv[1], '/' );
$seed   = json_decode( file_get_contents( $argv[2] ), true );
$plugin = isset( $argv[3] ) ? $argv[3] : '';
$failed = 0;
$passed = 0;

function same( $what, $want, $got ) {
	global $failed, $passed;
	if ( $want === $got ) {
		++$passed;
		echo "ok   $what\n";
		return;
	}
	++$failed;
	echo "FAIL $what\n  want ", json_encode( $want ), "\n  got  ", json_encode( $got ), "\n";
}

/** Ask the plugin for something. */
function api( $path, $body = null ) {
	global $base, $seed;
	$curl = curl_init( "$base/?rest_route=/shipseo/v1$path" );
	curl_setopt_array(
		$curl,
		array(
			CURLOPT_RETURNTRANSFER => true,
			CURLOPT_TIMEOUT        => 120,
			CURLOPT_USERPWD        => $seed['user'] . ':' . $seed['password'],
			CURLOPT_HTTPAUTH       => CURLAUTH_BASIC,
		)
	);
	if ( null !== $body ) {
		curl_setopt( $curl, CURLOPT_POST, true );
		curl_setopt( $curl, CURLOPT_HTTPHEADER, array( 'Content-Type: application/json' ) );
		curl_setopt( $curl, CURLOPT_POSTFIELDS, json_encode( (object) $body ) );
	}
	$text = curl_exec( $curl );
	$data = json_decode( (string) $text, true );
	if ( ! is_array( $data ) ) {
		echo "FAIL $path did not answer with JSON: ", substr( (string) $text, 0, 500 ), "\n";
		exit( 1 );
	}
	return $data;
}

/** A whole check. */
function check() {
	$got = api( '/start', array() );
	for ( $i = 0; $i < 60 && isset( $got['total'] ) && empty( $got['report'] ); $i++ ) {
		$got = api( '/step', array() );
	}
	if ( empty( $got['report'] ) ) {
		echo 'FAIL no report: ', json_encode( $got ), "\n";
		exit( 1 );
	}
	return $got['report'];
}

/** What a visitor is sent. */
function page( $url ) {
	$curl = curl_init( $url );
	curl_setopt_array(
		$curl,
		array(
			CURLOPT_RETURNTRANSFER => true,
			CURLOPT_FOLLOWLOCATION => true,
			CURLOPT_TIMEOUT        => 30,
		)
	);
	return (string) curl_exec( $curl );
}

/** Every title, or every description, in a page's head. */
function seen( $url, $field ) {
	$html = page( $url );
	$head = substr( $html, 0, (int) strpos( $html, '</head>' ) );
	preg_match_all( 'title' === $field ? '#<title[^>]*>(.*?)</title>#s' : '#<meta name=["\']description["\'] content="([^"]*)"#', $head, $m );
	return array_map(
		function ( $text ) {
			return html_entity_decode( trim( $text ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
		},
		$m[1]
	);
}

/** Apply a fix, then check it in a second request, as the screen does. */
function fix( $type, $post, $value, $check ) {
	$got = api(
		'/fix',
		array(
			'type'  => $type,
			'post'  => $post,
			'value' => $value,
		)
	);
	if ( ! isset( $got['pages'] ) ) {
		return $got;
	}
	return api(
		'/verify',
		array(
			'type'  => $type,
			'post'  => $post,
			'check' => $check,
			'pages' => $got['pages'],
		)
	);
}

function show( $report ) {
	foreach ( $report['groups'] as $group ) {
		echo "  [{$group['severity']}] {$group['id']}\n";
		foreach ( $group['items'] as $item ) {
			echo "      {$item['label']} | {$item['detail']}\n";
		}
	}
}

/** Problems in a report: check id => labels of the pages. */
function problems( $report ) {
	$out = array();
	foreach ( $report['groups'] as $group ) {
		$out[ $group['id'] ] = array_column( $group['items'], 'label' );
	}
	return $out;
}

$report = check();
echo "First check: {$report['pages']} pages\n";
show( $report );
same( 'knows the SEO plugin', $plugin, $report['seoPlugin'] );
same( 'sees that the site is hidden', true, isset( problems( $report )['robots.site-hidden'] ) );
same( 'makes it visible', true, fix( 'visibility', 0, '', 'robots.site-hidden' )['fixed'] );

$report = check();
echo "Once visible\n";
show( $report );
$found = problems( $report );
foreach ( array( 'robots.site-hidden', 'robots.site-blocked', 'title.duplicate', 'sitemap.missing', 'http.not-200', 'links.broken-internal', 'title.missing', 'schema.invalid-json' ) as $id ) {
	same( "no false alarm: $id", array(), isset( $found[ $id ] ) ? $found[ $id ] : array() );
}

if ( isset( $seed['private'] ) ) {
	// Hidden from Google on purpose, so never something to fix.
	same( 'basket, checkout and account left alone', array(), array_values( array_intersect( array_merge( array(), ...array_values( $found ) ), array( 'Cart', 'Checkout', 'My account' ) ) ) );
}

$before = array();
foreach ( $seed['urls'] as $name => $url ) {
	$before[ $name ] = array( seen( $url, 'title' ), seen( $url, 'description' ) );
	$title           = "Slate & tile \"$name\" in Leeds | Hartley's 100%";
	$description     = "Our $name page: slate & tile roofs repaired across Leeds, with a \"no leaks\" promise and a price before we start.";
	if ( 'All in One SEO' === $plugin ) {
		same( "$name: leaves the title to All in One SEO", true, isset( fix( 'title', $seed[ $name ], $title, 'title.length' )['code'] ) );
		same( "$name: page unchanged", $before[ $name ][0], seen( $url, 'title' ) );
		continue;
	}
	$got = fix( 'title', $seed[ $name ], $title, 'title.length' );
	same( "$name: title fixed", true, isset( $got['fixed'] ) ? $got['fixed'] : $got );
	same( "$name: visitors get the title, once", array( $title ), seen( $url, 'title' ) );
	$got = fix( 'description', $seed[ $name ], $description, 'meta.description.missing' );
	same( "$name: description fixed", true, isset( $got['fixed'] ) ? $got['fixed'] : $got );
	same( "$name: visitors get the description, once", array( $description ), seen( $url, 'description' ) );
}

same( 'picture described', true, fix( 'alt', $seed['image'], 'A new slate roof in "Leeds"', 'images.alt-empty' )['fixed'] );
foreach ( array_intersect_key( $seed['urls'], array_flip( array( 'services', 'built', 'product' ) ) ) as $name => $url ) {
	same( "$name: visitors get the picture's description", true, (bool) preg_match( '/<img[^>]+alt="A new slate roof in (&quot;|&#0?34;|&#8220;)Leeds/', page( $url ) ) );
}

$business = array(
	'name'     => 'Hartley Roofing',
	'type'     => 'RoofingContractor',
	'phone'    => '0113 496 0000',
	'street'   => '1 High Street',
	'town'     => 'Leeds',
	'postcode' => 'LS1 4AP',
	'country'  => 'GB',
);
same( 'business details added', true, fix( 'business', 0, $business, 'schema.home-missing-org' )['fixed'] );
same( 'visitors get the business details', 1, substr_count( page( $seed['urls']['home'] ), 'RoofingContractor' ) );

$report = check();
echo "After the fixes\n";
show( $report );
foreach ( $report['changes'] as $change ) {
	$got = api( '/undo', array( 'id' => $change['id'] ) );
	same( "undo: {$change['label']}", true, isset( $got['pages'] ) ? true : $got );
}
foreach ( $before as $name => $old ) {
	// The site went back to hidden as well, which changes neither of these.
	same( "$name: back as it was", $old, array( seen( $seed['urls'][ $name ], 'title' ), seen( $seed['urls'][ $name ], 'description' ) ) );
}

echo "$passed passed, $failed failed\n";
exit( $failed ? 1 : 0 );
