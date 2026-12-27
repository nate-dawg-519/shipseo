<?php
/**
 * The checks. Takes facts about the site and its pages, returns problems. Same ids and thresholds as the
 * ShipSEO command line tool wherever both have the check, so the two never disagree about what counts.
 * No WordPress functions here, so it can be tested on its own.
 *
 * @package ShipSEO
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** Facts to problems. */
class ShipSEO_Checks {

	/** Pages where a business puts its own details: /contact/, /about-us/, /find-us/, /book-online/ and so on. */
	const OWN_DETAILS_PAGE = '~/(?:contact|about|find|visit|location|branch|book|quote|get-in-touch|opening|hours)[a-z-]*(?:\.[a-z]+)?/?$~i';

	const TITLE_MIN = 10;
	const TITLE_MAX = 70;
	const DESC_MIN  = 50;
	const DESC_MAX  = 160;
	const THIN      = 100;

	/** Schema.org types that already tell Google who runs the site. */
	const BUSINESS_TYPE = '/(Organization|Corporation|Business|Store|Shop|Restaurant|Service|Contractor|Salon|Agent|Agency|Clinic|Repair|Rental|Dealer|Gym|Club|Hotel|Hostel|Motel|Resort|School|NGO)$|^(Plumber|Electrician|Locksmith|HousePainter|Bakery|BarOrPub|Brewery|Winery|Dentist|Physician|Optician|Pharmacy|Attorney|Notary|Florist|DaySpa|ChildCare|BedAndBreakfast|Campground|VeterinaryCare|FoodEstablishment|LodgingBusiness|TattooParlor|ArtGallery|Library|Hospital)$/';

	/**
	 * Run every check.
	 *
	 * @param array $site  Facts about the whole site.
	 * @param array $pages Facts about each page, from ShipSEO_Reader plus url, status and post_id.
	 * @return array[] Check id => list of problems, each with page (index or null), severity and data.
	 */
	public static function run( $site, $pages ) {
		$found = array();
		$add   = function ( $id, $severity, $page = null, $data = array() ) use ( &$found ) {
			$found[ $id ][] = array(
				'page'     => $page,
				'severity' => $severity,
				'data'     => $data,
			);
		};

		self::site_checks( $site, $pages, $add );

		$titles       = array();
		$descriptions = array();
		$images       = array();
		foreach ( $pages as $i => $p ) {
			if ( 200 !== $p['status'] ) {
				$add( 'http.not-200', 'high', $i, array( 'status' => $p['status'] ) );
				continue;
			}

			foreach ( $p['images'] as $image ) {
				$key = $image['id'] ? 'id' . $image['id'] : $image['src'];
				if ( ! isset( $images[ $key ] ) ) {
					$images[ $key ] = $image + array( 'pages' => array() );
				}
				$images[ $key ]['missing'] = $images[ $key ]['missing'] || $image['missing'];
				$images[ $key ]['pages'][] = $i;
			}

			if ( ! count( $p['h1s'] ) ) {
				$add( 'h1.missing', 'medium', $i );
			} elseif ( count( $p['h1s'] ) > 1 ) {
				$add( 'h1.multiple', 'low', $i, array( 'h1s' => array_slice( $p['h1s'], 0, 3 ) ) );
			}
			if ( ! $p['viewport'] ) {
				$add( 'html.viewport-missing', 'medium', $i );
			}
			if ( '' === $p['lang'] ) {
				$add( 'html.lang-missing', 'low', $i );
			}
			if ( $p['schema_bad'] ) {
				$add( 'schema.invalid-json', 'medium', $i );
			}
			if ( ! empty( $p['starter'] ) ) {
				// The advice is to bin it, so there is no point asking for a better title as well.
				$add( 'content.leftover-template', 'medium', $i, array( 'starter' => true ) );
				continue;
			}
			if ( $p['placeholder'] ) {
				$add( 'content.leftover-template', 'medium', $i, array( 'starter' => false ) );
			}

			// While the whole site is hidden every page says noindex, so that alone says nothing about one page.
			if ( ! $site['hidden'] && self::noindex( $p ) ) {
				if ( empty( $p['home'] ) ) {
					$add( 'robots.page-hidden', 'low', $i );
				}
				continue;
			}

			// From here on: only pages meant to be found.
			$length = self::length( $p['title'] );
			if ( ! $length ) {
				$add( 'title.missing', 'high', $i );
			} else {
				$titles[ self::fold( $p['title'] ) ][] = $i;
				if ( preg_match( '/^(home|homepage|index|untitled|welcome|new page|document|page title|title)$/i', $p['title'] ) ) {
					$add( 'title.generic', 'medium', $i, array( 'text' => $p['title'] ) );
				} elseif ( $length < self::TITLE_MIN || $length > self::TITLE_MAX ) {
					$add( 'title.length', 'low', $i, self::text_data( $p['title'], $length ) );
				}
			}
			$length = self::length( $p['description'] );
			if ( ! $length ) {
				$add( 'meta.description.missing', 'medium', $i );
			} else {
				$descriptions[ self::fold( $p['description'] ) ][] = $i;
				if ( $length < self::DESC_MIN || $length > self::DESC_MAX ) {
					$add( 'meta.description.length', 'low', $i, self::text_data( $p['description'], $length ) );
				}
			}
			$missing = array_keys(
				array_filter(
					$p['og'],
					function ( $v ) {
						return '' === $v;
					}
				)
			);
			if ( $missing ) {
				$add( 'og.missing', 'low', $i, array( 'missing' => $missing ) );
			}
			if ( $p['words'] < self::THIN && empty( $p['home'] ) ) {
				$add( 'html.thin-server-html', 'low', $i, array( 'words' => $p['words'] ) );
			}
		}

		foreach ( array(
			'title.duplicate'            => $titles,
			'meta.description.duplicate' => $descriptions,
		) as $id => $groups ) {
			foreach ( $groups as $indexes ) {
				if ( count( $indexes ) < 2 ) {
					continue;
				}
				foreach ( $indexes as $i ) {
					$text = 'title.duplicate' === $id ? $pages[ $i ]['title'] : $pages[ $i ]['description'];
					$add(
						$id,
						'title.duplicate' === $id ? 'high' : 'medium',
						$i,
						array(
							'text'   => $text,
							'copies' => count( $indexes ),
						)
					);
				}
			}
		}

		foreach ( $images as $image ) {
			$add( $image['missing'] ? 'images.alt-missing' : 'images.alt-empty', $image['missing'] ? 'medium' : 'low', $image['pages'][0], $image );
		}

		foreach ( $site['broken'] as $link ) {
			$add( 'links.broken-internal', 'high', $link['pages'][0], $link );
		}

		return $found;
	}

	/**
	 * Checks about the site as a whole.
	 *
	 * @param array    $site  Site facts.
	 * @param array    $pages Page facts.
	 * @param callable $add   Records a problem.
	 */
	private static function site_checks( $site, $pages, $add ) {
		$home = isset( $pages[0] ) && 200 === $pages[0]['status'] ? $pages[0] : null;

		if ( $site['hidden'] ) {
			$add( 'robots.site-hidden', 'critical' );
		} elseif ( $home && self::noindex( $home ) ) {
			$add( 'robots.site-blocked', 'critical', 0, array( 'by' => 'noindex' ) );
		}
		if ( null !== $site['robots'] ) {
			if ( ! ShipSEO_Robots::allowed( $site['robots'], $site['path'], 'googlebot' ) ) {
				$add( 'robots.site-blocked', 'critical', null, array( 'by' => 'robots.txt' ) );
			}
			$ai = ShipSEO_Robots::blocked_ai( $site['robots'] );
			if ( $ai ) {
				$add( 'ai.bots-blocked', 'medium', null, array( 'names' => $ai ) );
			}
		}
		// WordPress switches its sitemap off while the site is hidden, so this would only repeat the first problem.
		if ( ! $site['hidden'] && ! $site['sitemap'] ) {
			$add( 'sitemap.missing', 'medium' );
		}
		if ( ! $site['https'] ) {
			$add( 'http.not-secure', 'high' );
		}
		if ( $site['plain_links'] ) {
			$add( 'links.plain-addresses', 'medium' );
		}
		if ( ! $home ) {
			return;
		}

		if ( ! preg_grep( self::BUSINESS_TYPE, $home['schema'] ) ) {
			$add( 'schema.home-missing-org', 'medium' );
		}

		$phone = self::own_detail( $pages, 'phones' );
		$tel   = false;
		foreach ( $pages as $p ) {
			$tel = $tel || ( 200 === $p['status'] && $p['tel'] );
		}
		if ( $phone && ! $tel ) {
			$add( 'local.phone-not-tappable', 'medium', $phone[0], array( 'phone' => $phone[1] ) );
		}
	}

	/**
	 * The first phone number or postcode that is the site's own: on the home page, on a contact-type page, or on at
	 * least half the pages (a footer). A guide that quotes another company's number is not giving its own.
	 *
	 * @param array[] $pages Page facts.
	 * @param string  $field phones or postcodes.
	 * @return array|null Position of a page that shows it, and the text.
	 */
	public static function own_detail( $pages, $field ) {
		$pages = array_filter(
			$pages,
			function ( $p ) {
				return 200 === $p['status'];
			}
		);
		$seen  = array();
		foreach ( $pages as $p ) {
			foreach ( $p[ $field ] as $text ) {
				$seen[ $text ] = isset( $seen[ $text ] ) ? $seen[ $text ] + 1 : 1;
			}
		}
		foreach ( $pages as $i => $p ) {
			$own = $p['home'] || preg_match( self::OWN_DETAILS_PAGE, (string) parse_url( $p['url'], PHP_URL_PATH ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.parse_url_parse_url -- This file runs without WordPress.
			foreach ( $p[ $field ] as $text ) {
				if ( $own || ( $seen[ $text ] >= 2 && $seen[ $text ] * 2 >= count( $pages ) ) ) {
					return array( $i, $text );
				}
			}
		}
		return null;
	}

	/**
	 * Does the page ask to be left out of search? "none" means noindex and nofollow.
	 *
	 * @param array $p Page facts.
	 * @return bool
	 */
	public static function noindex( $p ) {
		return (bool) preg_match( '/\b(noindex|none)\b/i', $p['robots'] . ' ' . $p['header_robots'] );
	}

	/**
	 * Characters, not bytes.
	 *
	 * @param string $s Text.
	 * @return int
	 */
	public static function length( $s ) {
		return function_exists( 'mb_strlen' ) ? mb_strlen( $s, 'UTF-8' ) : strlen( $s );
	}

	/**
	 * Lower case, for comparing.
	 *
	 * @param string $s Text.
	 * @return string
	 */
	private static function fold( $s ) {
		return function_exists( 'mb_strtolower' ) ? mb_strtolower( $s, 'UTF-8' ) : strtolower( $s );
	}

	/**
	 * Text with its length, for the length checks.
	 *
	 * @param string $text   Text.
	 * @param int    $length Characters.
	 * @return array
	 */
	private static function text_data( $text, $length ) {
		return array(
			'text'   => $text,
			'length' => $length,
		);
	}
}
