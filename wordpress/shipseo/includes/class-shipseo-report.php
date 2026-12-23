<?php
/**
 * Turns the results of a check into what the owner sees.
 *
 * @package ShipSEO
 */

defined( 'ABSPATH' ) || exit;

/** Builds the report. */
class ShipSEO_Report {

	const RANK      = array(
		'critical' => 0,
		'high'     => 1,
		'medium'   => 2,
		'low'      => 3,
	);
	const MAX_ITEMS = 50;

	/**
	 * The report for a finished check, or null when there is none.
	 *
	 * @param array|null $scan State.
	 * @return array|null
	 */
	public static function build( $scan ) {
		if ( ! $scan || ! $scan['done'] ) {
			return null;
		}
		$found  = self::problems( $scan );
		$groups = array();
		$passed = array();
		foreach ( ShipSEO_Guides::all() as $id => $guide ) {
			if ( empty( $found[ $id ] ) ) {
				$passed[] = $guide['pass'];
				continue;
			}
			$severity = 'low';
			$items    = array();
			foreach ( $found[ $id ] as $problem ) {
				if ( self::RANK[ $problem['severity'] ] < self::RANK[ $severity ] ) {
					$severity = $problem['severity'];
				}
				if ( count( $items ) < self::MAX_ITEMS ) {
					$items[] = self::item( $id, $problem, $scan['pages'] );
				}
			}
			$groups[] = array(
				'id'       => $id,
				'severity' => $severity,
				'title'    => $guide['title'],
				'why'      => $guide['why'],
				'steps'    => $guide['steps'],
				'count'    => count( $found[ $id ] ),
				'items'    => $items,
				'action'   => self::action( $id ),
			);
		}
		usort(
			$groups,
			function ( $a, $b ) {
				return self::RANK[ $a['severity'] ] - self::RANK[ $b['severity'] ];
			}
		);
		return array(
			/* translators: %s: how long ago, such as "2 hours". */
			'checked'   => sprintf( __( 'Checked %s ago', 'shipseo' ), human_time_diff( $scan['finished'] ) ),
			'pages'     => count( $scan['pages'] ),
			'total'     => $scan['total'],
			'groups'    => $groups,
			'passed'    => $passed,
			'changes'   => ShipSEO_Fixes::history(),
			'seoPlugin' => ShipSEO_Seo_Fields::plugin_name(),
			'business'  => ShipSEO_Business::draft( $scan['pages'] ),
		);
	}

	/**
	 * Every problem in a check.
	 *
	 * @param array $scan State.
	 * @return array[]
	 */
	public static function problems( $scan ) {
		// Pages moved to the Bin since the check are no longer a problem.
		$pages = array_filter(
			$scan['pages'],
			function ( $page ) {
				return ! $page['post_id'] || 'publish' === get_post_status( $page['post_id'] );
			}
		);
		return ShipSEO_Checks::run( $scan['site'] + array( 'broken' => $scan['broken'] ), $pages );
	}

	/**
	 * A button that fixes the whole group at once, if there is one.
	 *
	 * @param string $id Check.
	 * @return string
	 */
	private static function action( $id ) {
		if ( 'robots.site-hidden' === $id ) {
			return 'visibility';
		}
		if ( 'schema.home-missing-org' === $id && ! get_option( 'shipseo_business' ) ) {
			return 'business';
		}
		if ( 'og.missing' === $id && '' === ShipSEO_Seo_Fields::plugin() && ! get_option( 'shipseo_social' ) ) {
			return 'social';
		}
		return '';
	}

	/**
	 * One line in a group: which page, what was seen, and the fix on offer.
	 *
	 * @param string  $id      Check.
	 * @param array   $problem Problem.
	 * @param array[] $pages   Page facts.
	 * @return array
	 */
	private static function item( $id, $problem, $pages ) {
		$page = null === $problem['page'] ? null : $pages[ $problem['page'] ];
		$data = $problem['data'];
		$item = array(
			'label'  => '',
			'url'    => '',
			'edit'   => '',
			'detail' => self::detail( $id, $data, $page ),
			'fix'    => null,
		);
		if ( ! $page ) {
			return $item;
		}
		$post_id       = $page['post_id'];
		$item['label'] = $page['home'] ? __( 'Home page', 'shipseo' ) : wp_specialchars_decode( get_the_title( $post_id ), ENT_QUOTES );
		if ( '' === $item['label'] ) {
			$item['label'] = $page['url'];
		}
		$item['url'] = $page['url'];
		if ( $post_id && current_user_can( 'edit_post', $post_id ) ) {
			$item['edit'] = (string) get_edit_post_link( $post_id, 'raw' );
		}

		$field = 0 === strpos( $id, 'title.' ) ? 'title' : ( 0 === strpos( $id, 'meta.description.' ) ? 'description' : '' );
		if ( $field && ShipSEO_Seo_Fields::writable( $post_id, $field ) ) {
			$item['fix'] = array(
				'type'  => $field,
				'post'  => $post_id,
				'value' => self::suggest( $field, $page ),
			);
		} elseif ( 0 === strpos( $id, 'images.' ) ) {
			$attachment     = self::attachment( $data );
			$item['image']  = $data['src'];
			$item['detail'] = wp_basename( (string) wp_parse_url( $data['src'], PHP_URL_PATH ) );
			if ( $attachment ) {
				$item['fix'] = array(
					'type'  => 'alt',
					'post'  => $attachment,
					'value' => (string) get_post_meta( $attachment, '_wp_attachment_image_alt', true ),
				);
			}
		} elseif ( 'content.leftover-template' === $id && $data['starter'] && current_user_can( 'delete_post', $post_id ) ) {
			$item['fix'] = array(
				'type' => 'bin',
				'post' => $post_id,
			);
		}
		return $item;
	}

	/**
	 * The media library entry for a picture.
	 *
	 * @param array $image Picture facts.
	 * @return int 0 when it is not in the library.
	 */
	public static function attachment( $image ) {
		$id = $image['id'];
		if ( ! $id ) {
			$id = attachment_url_to_postid( $image['src'] );
			if ( ! $id ) {
				// Pages usually show a resized copy, photo-300x200.jpg, and the library knows only photo.jpg.
				$id = attachment_url_to_postid( preg_replace( '/-\d+x\d+(?=\.[a-z]+$)/i', '', $image['src'] ) );
			}
		}
		return $id && 'attachment' === get_post_type( $id ) && current_user_can( 'edit_post', $id ) ? (int) $id : 0;
	}

	/**
	 * A starting point in the page's own words, for the owner to improve.
	 *
	 * @param string $field title or description.
	 * @param array  $page  Page facts.
	 * @return string
	 */
	private static function suggest( $field, $page ) {
		if ( 'title' === $field ) {
			$site  = wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES );
			$name  = $page['home'] ? '' : wp_specialchars_decode( get_the_title( $page['post_id'] ), ENT_QUOTES );
			$start = $page['h1s'] && '' !== $page['h1s'][0] ? $page['h1s'][0] : $name;
			$parts = array_unique( array_filter( array( $start, $site ) ) );
			return self::shorten( ShipSEO_Checks::length( implode( ' | ', $parts ) ) > 65 ? $start : implode( ' | ', $parts ), 60 );
		}
		// A home page that lists posts opens with somebody's latest post, which says nothing about the site.
		$lead = $page['post_id'] ? $page['lead'] : wp_specialchars_decode( get_bloginfo( 'description' ), ENT_QUOTES );
		$text = '' !== $page['description'] ? $page['description'] : $lead;
		return self::shorten( $text, 155 );
	}

	/**
	 * Shorten at the end of a sentence, or failing that a word.
	 *
	 * @param string $text Text.
	 * @param int    $max  Characters.
	 * @return string
	 */
	private static function shorten( $text, $max ) {
		if ( ShipSEO_Checks::length( $text ) <= $max ) {
			return $text;
		}
		$cut = mb_substr( $text, 0, $max );
		if ( preg_match( '/^.{70,}[.!?](?=\s)/us', $cut . ' ', $m ) ) {
			return $m[0];
		}
		return rtrim( preg_replace( '/\s+\S*$/u', '', $cut ), " ,;:-|\t" );
	}

	/**
	 * What was seen, in a few words.
	 *
	 * @param string     $id   Check.
	 * @param array      $data Problem data.
	 * @param array|null $page Page facts.
	 * @return string
	 */
	private static function detail( $id, $data, $page ) {
		switch ( $id ) {
			case 'title.duplicate':
			case 'meta.description.duplicate':
				/* translators: 1: number of pages, 2: the shared text. */
				return sprintf( __( '%1$d pages say: %2$s', 'shipseo' ), $data['copies'], $data['text'] );
			case 'title.generic':
				return $data['text'];
			case 'title.length':
			case 'meta.description.length':
				/* translators: 1: number of characters, 2: the text. */
				return sprintf( __( '%1$d characters: %2$s', 'shipseo' ), $data['length'], $data['text'] );
			case 'h1.multiple':
				return implode( ' / ', $data['h1s'] );
			case 'html.thin-server-html':
				/* translators: %d: number of words. */
				return sprintf( _n( '%d word', '%d words', $data['words'], 'shipseo' ), $data['words'] );
			case 'local.phone-not-tappable':
				return $data['phone'];
			case 'ai.bots-blocked':
				return implode( ', ', $data['names'] );
			case 'links.broken-internal':
				$pages = count( $data['pages'] );
				if ( 1 === $pages ) {
					return $data['url'];
				}
				/* translators: 1: broken address, 2: number of pages. */
				return sprintf( __( '%1$s (on %2$d pages)', 'shipseo' ), $data['url'], $pages );
			case 'content.leftover-template':
				return $data['starter'] ? __( 'An example WordPress made when your site was set up', 'shipseo' ) : __( 'Has placeholder text', 'shipseo' );
			case 'http.not-200':
				/* translators: %d: HTTP status code. */
				return $data['status'] ? sprintf( __( 'Error %d', 'shipseo' ), $data['status'] ) : $page['error'];
			case 'robots.site-blocked':
				return 'robots.txt' === $data['by'] ? __( 'Blocked by robots.txt', 'shipseo' ) : __( 'The page says noindex', 'shipseo' );
			case 'og.missing':
				$names = array(
					'title'       => __( 'title', 'shipseo' ),
					'description' => __( 'description', 'shipseo' ),
					'image'       => __( 'picture', 'shipseo' ),
				);
				/* translators: %s: list of missing things, such as "title, picture". */
				return sprintf( __( 'Missing: %s', 'shipseo' ), implode( ', ', array_intersect_key( $names, array_flip( $data['missing'] ) ) ) );
			default:
				return '';
		}
	}
}
