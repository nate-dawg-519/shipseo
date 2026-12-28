<?php
/**
 * Reads one page of HTML the way a search engine does and keeps only the facts the checks need.
 * No WordPress functions here, so it can be tested on its own.
 *
 * @package ShipSEO
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** HTML to facts. */
class ShipSEO_Reader {

	/** UK numbers with the usual spacing; other countries in +CC form. Same rule as the ShipSEO command line tool. */
	const PHONE = '/(?:\+44\s?(?:\(0\)\s?)?|\b0)(?:1\d{2,4}|2\d|3\d{2}|7\d{3}|8\d{2})[\s-]?\d{3,4}[\s-]?\d{3,4}\b|\+(?!44)[1-9]\d{0,2}[\s-]?\(?\d{1,4}\)?(?:[\s-]?\d{2,4}){2,4}\b/u';

	/** A full UK postcode, as written on a page. */
	const POSTCODE = '/\b(?:GIR ?0AA|[A-PR-UWYZ](?:\d[\dA-HJKPSTUW]?|[A-HK-Y]\d[\dABEHMNPRV-Y]?) ?\d[ABD-HJLNP-UW-Z]{2})\b/u';

	/** Placeholder text left on a live page. */
	const PLACEHOLDER = '/\blorem ipsum\b|click here to (?:add|edit) (?:your own )?text|add your text here|your (?:business|company) name here/iu';

	/**
	 * Read a page.
	 *
	 * @param string $html Raw HTML.
	 * @param string $url  Address the HTML came from.
	 * @return array Facts about the page.
	 */
	public static function read( $html, $url ) {
		$doc      = new DOMDocument();
		$previous = libxml_use_internal_errors( true );
		// The declaration makes libxml read the bytes as UTF-8; without it accents and pound signs are mangled.
		$doc->loadHTML( '<?xml encoding="utf-8" ?>' . self::to_utf8( $html ), LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING );
		libxml_clear_errors();
		libxml_use_internal_errors( $previous );
		$x = new DOMXPath( $doc );

		$page = array(
			'title'       => self::text( $x, '//head/title' ),
			'description' => self::meta( $x, 'name', 'description' ),
			'robots'      => trim( self::meta( $x, 'name', 'robots' ) . ' ' . self::meta( $x, 'name', 'googlebot' ) ),
			'viewport'    => '' !== self::meta( $x, 'name', 'viewport' ),
			'lang'        => self::attr( $x, '/html', 'lang' ),
			'canonical'   => self::attr( $x, '//link[' . self::is( 'rel', 'canonical' ) . ']', 'href' ),
			'og'          => array(
				'title'       => self::meta( $x, 'property', 'og:title' ),
				'description' => self::meta( $x, 'property', 'og:description' ),
				'image'       => self::meta( $x, 'property', 'og:image' ),
			),
			'h1s'         => array(),
			'schema'      => array(),
			'schema_bad'  => 0,
			'links'       => array(),
			'images'      => array(),
			'tel'         => false,
		);

		foreach ( $x->query( '//h1' ) as $h1 ) {
			$page['h1s'][] = self::clip( self::squash( $h1->textContent ), 200 );
		}
		$page['h1s'] = array_slice( $page['h1s'], 0, 10 );

		foreach ( $x->query( '//script[' . self::is( 'type', 'application/ld+json' ) . ']' ) as $script ) {
			$data = json_decode( trim( $script->textContent ), true );
			if ( null === $data ) {
				++$page['schema_bad'];
			} else {
				self::types( $data, $page['schema'] );
			}
		}
		$page['schema'] = array_values( array_unique( $page['schema'] ) );

		$links = array();
		foreach ( $x->query( '//a[@href]' ) as $a ) {
			$href = trim( $a->getAttribute( 'href' ) );
			if ( 0 === stripos( $href, 'tel:' ) ) {
				// A builder's placeholder such as tel:+10000000000 is not a way to call anyone.
				$digits = preg_replace( '/\D/', '', rawurldecode( $href ) );
				if ( strlen( $digits ) >= 9 && ! preg_match( '/^1?0+$/', $digits ) ) {
					$page['tel'] = true;
				}
				continue;
			}
			$abs = self::absolute( $href, $url );
			if ( $abs && self::same_site( $abs, $url ) ) {
				$links[ $abs ] = true;
			}
		}
		$page['links'] = array_slice( array_keys( $links ), 0, 300 );

		foreach ( $x->query( '//img' ) as $img ) {
			$src = $img->getAttribute( 'src' );
			if ( '' === $src || 0 === strpos( $src, 'data:' ) ) {
				$src = $img->getAttribute( 'data-src' );
			}
			// An image marked as decoration needs no description.
			if ( '' === $src || 'presentation' === $img->getAttribute( 'role' ) || 'true' === $img->getAttribute( 'aria-hidden' ) ) {
				continue;
			}
			$has = $img->hasAttribute( 'alt' );
			if ( $has && '' !== trim( $img->getAttribute( 'alt' ) ) ) {
				continue;
			}
			$id = preg_match( '/\bwp-image-(\d+)\b/', $img->getAttribute( 'class' ), $m ) ? (int) $m[1] : 0;
			// alt="" is a valid way to say "decoration", so it only counts on pictures someone placed in their content.
			if ( $has && ! $id ) {
				continue;
			}
			$abs = self::absolute( $src, $url );
			if ( $abs ) {
				$page['images'][] = array(
					'src'     => $abs,
					'id'      => $id,
					'missing' => ! $has,
				);
			}
		}
		$page['images'] = array_slice( $page['images'], 0, 60 );

		$drop = array();
		foreach ( $x->query( '//script|//style|//noscript|//template|//svg|//*[@hidden]|//*[@aria-hidden="true"]' ) as $node ) {
			$drop[] = $node;
		}
		foreach ( $drop as $node ) {
			if ( $node->parentNode ) {
				$node->parentNode->removeChild( $node );
			}
		}

		// Text nodes are joined with spaces, because builders put a postcode and the next line in neighbouring elements.
		$all  = self::words( $x, '//body//text()' );
		$main = self::words( $x, '//main//text()' );
		if ( '' === $main ) {
			$main = $all;
		}
		$page['words']       = '' === $main ? 0 : count( explode( ' ', $main ) );
		$page['lead']        = self::lead( $x );
		$page['placeholder'] = (bool) preg_match( self::PLACEHOLDER, $all );
		preg_match_all( self::PHONE, $all, $phones );
		preg_match_all( self::POSTCODE, $all, $postcodes );
		$page['phones']    = array_slice( array_values( array_unique( array_map( 'trim', $phones[0] ) ) ), 0, 3 );
		$page['postcodes'] = array_slice( array_values( array_unique( $postcodes[0] ) ), 0, 3 );

		return $page;
	}

	/**
	 * Was this sent in place of the real page? These arrive looking like a page that opened properly.
	 *
	 * @param string $html Page.
	 * @return string "security" for a host's browser check, "coming-soon" for WooCommerce's, or empty.
	 */
	public static function stand_in( $html ) {
		// InfinityFree and its sister hosts, then SiteGround.
		if ( ( false !== strpos( $html, '/aes.js' ) && false !== strpos( $html, '__test=' ) ) || false !== strpos( $html, '/.well-known/sgcaptcha/' ) ) {
			return 'security';
		}
		return preg_match( '/<meta name=["\']woo-coming-soon-page["\']/', $html ) ? 'coming-soon' : '';
	}

	/**
	 * Make a link absolute and drop its #fragment. Returns null for anything that is not a web address.
	 *
	 * @param string $href Link as written.
	 * @param string $base Page it was found on.
	 * @return string|null
	 */
	public static function absolute( $href, $base ) {
		$href = trim( preg_replace( '/#.*$/s', '', trim( $href ) ) );
		if ( '' === $href ) {
			return null;
		}
		if ( preg_match( '#^https?://#i', $href ) ) {
			return $href;
		}
		if ( preg_match( '/^[a-z][a-z0-9+.-]*:/i', $href ) ) {
			return null;
		}
		$b = parse_url( $base ); // phpcs:ignore WordPress.WP.AlternativeFunctions.parse_url_parse_url -- no WordPress in this class, and PHP 5.4.7+ behaves the same.
		if ( empty( $b['host'] ) ) {
			return null;
		}
		if ( 0 === strpos( $href, '//' ) ) {
			return $b['scheme'] . ':' . $href;
		}
		$root = $b['scheme'] . '://' . $b['host'] . ( isset( $b['port'] ) ? ':' . $b['port'] : '' );
		$path = isset( $b['path'] ) ? $b['path'] : '/';
		if ( '/' === $href[0] ) {
			return $root . self::dots( $href );
		}
		if ( '?' === $href[0] ) {
			return $root . $path . $href;
		}
		return $root . self::dots( substr( $path, 0, strrpos( $path, '/' ) + 1 ) . $href );
	}

	/**
	 * Same website, ignoring www.
	 *
	 * @param string $a One address.
	 * @param string $b Another address.
	 * @return bool
	 */
	public static function same_site( $a, $b ) {
		return '' !== self::host( $a ) && self::host( $a ) === self::host( $b );
	}

	/**
	 * Host and port without www.
	 *
	 * @param string $url Address.
	 * @return string
	 */
	private static function host( $url ) {
		$p = parse_url( $url ); // phpcs:ignore WordPress.WP.AlternativeFunctions.parse_url_parse_url -- as above.
		if ( empty( $p['host'] ) ) {
			return '';
		}
		return preg_replace( '/^www\./', '', strtolower( $p['host'] ) ) . ( isset( $p['port'] ) ? ':' . $p['port'] : '' );
	}

	/**
	 * Resolve ./ and ../ in a path, leaving any query alone.
	 *
	 * @param string $path Path with optional query.
	 * @return string
	 */
	private static function dots( $path ) {
		$bits  = explode( '?', $path, 2 );
		$out   = array();
		$parts = explode( '/', $bits[0] );
		$last  = end( $parts );
		foreach ( $parts as $part ) {
			if ( '..' === $part ) {
				if ( count( $out ) > 1 ) {
					array_pop( $out );
				}
			} elseif ( '.' !== $part ) {
				$out[] = $part;
			}
		}
		$clean = implode( '/', $out );
		if ( ( '.' === $last || '..' === $last ) && '/' !== substr( $clean, -1 ) ) {
			$clean .= '/';
		}
		return $clean . ( isset( $bits[1] ) ? '?' . $bits[1] : '' );
	}

	/**
	 * Convert to UTF-8 when the page says it is something else.
	 *
	 * @param string $html Raw HTML.
	 * @return string
	 */
	private static function to_utf8( $html ) {
		if ( function_exists( 'mb_convert_encoding' ) && preg_match( '/<meta[^>]+charset=["\']?([a-z0-9_-]+)/i', substr( $html, 0, 4096 ), $m ) && 'utf-8' !== strtolower( $m[1] ) ) {
			$known = array_map( 'strtolower', mb_list_encodings() );
			if ( in_array( strtolower( $m[1] ), $known, true ) ) {
				// libxml would believe the page's own label and convert it a second time.
				return str_replace( $m[0], str_replace( $m[1], 'utf-8', $m[0] ), mb_convert_encoding( $html, 'UTF-8', $m[1] ) );
			}
		}
		return $html;
	}

	/**
	 * XPath test for an attribute value, ignoring upper and lower case.
	 *
	 * @param string $name  Attribute.
	 * @param string $value Lower case value. Only ever a constant from this class.
	 * @return string
	 */
	private static function is( $name, $value ) {
		return "translate(normalize-space(@$name),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')='$value'";
	}

	/**
	 * Content of a meta tag.
	 *
	 * @param DOMXPath $x     Document.
	 * @param string   $attr  name or property.
	 * @param string   $value Which tag.
	 * @return string
	 */
	private static function meta( $x, $attr, $value ) {
		return self::attr( $x, '//meta[' . self::is( $attr, $value ) . ']', 'content' );
	}

	/**
	 * An attribute of the first match.
	 *
	 * @param DOMXPath $x     Document.
	 * @param string   $query XPath.
	 * @param string   $name  Attribute.
	 * @return string
	 */
	private static function attr( $x, $query, $name ) {
		$node = $x->query( $query )->item( 0 );
		return $node ? self::clip( self::squash( $node->getAttribute( $name ) ), 1000 ) : '';
	}

	/**
	 * Text of the first match.
	 *
	 * @param DOMXPath $x     Document.
	 * @param string   $query XPath.
	 * @return string
	 */
	private static function text( $x, $query ) {
		$node = $x->query( $query )->item( 0 );
		return $node ? self::clip( self::squash( $node->textContent ), 500 ) : '';
	}

	/**
	 * All matching text nodes as one line.
	 *
	 * @param DOMXPath $x     Document.
	 * @param string   $query XPath.
	 * @return string
	 */
	private static function words( $x, $query ) {
		$parts = array();
		foreach ( $x->query( $query ) as $node ) {
			$parts[] = $node->nodeValue;
		}
		return self::squash( implode( ' ', $parts ) );
	}

	/**
	 * The first real paragraph: a starting point for a description the owner then edits.
	 *
	 * @param DOMXPath $x Document.
	 * @return string
	 */
	private static function lead( $x ) {
		foreach ( array( '//main//p', '//article//p', '//body//p' ) as $query ) {
			foreach ( $x->query( $query ) as $p ) {
				$text = self::squash( $p->textContent );
				if ( strlen( $text ) >= 60 ) {
					return self::clip( $text, 400 );
				}
			}
		}
		return '';
	}

	/**
	 * Collect every schema.org type in a block of structured data.
	 *
	 * @param mixed    $node Decoded JSON.
	 * @param string[] $out  Types found so far.
	 */
	private static function types( $node, &$out ) {
		if ( ! is_array( $node ) ) {
			return;
		}
		if ( isset( $node['@type'] ) ) {
			foreach ( (array) $node['@type'] as $type ) {
				if ( is_string( $type ) ) {
					$out[] = preg_replace( '#^(?:https?://schema\.org/|schema:)#i', '', $type );
				}
			}
		}
		foreach ( $node as $key => $child ) {
			if ( is_int( $key ) || '@graph' === $key ) {
				self::types( $child, $out );
			}
		}
	}

	/**
	 * Collapse whitespace.
	 *
	 * @param string $s Text.
	 * @return string
	 */
	private static function squash( $s ) {
		$clean = preg_replace( '/\s+/u', ' ', $s );
		return trim( null === $clean ? $s : $clean );
	}

	/**
	 * Limit length without cutting a character in half.
	 *
	 * @param string $s   Text.
	 * @param int    $max Characters.
	 * @return string
	 */
	private static function clip( $s, $max ) {
		return function_exists( 'mb_substr' ) ? mb_substr( $s, 0, $max, 'UTF-8' ) : substr( $s, 0, $max );
	}
}
