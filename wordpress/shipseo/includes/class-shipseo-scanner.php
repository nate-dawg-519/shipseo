<?php
/**
 * Opens the site's own pages, as a visitor who is not signed in, and records what is there.
 *
 * Every request goes to this website and nowhere else: redirects are followed by hand and never off the site.
 * The work is done in short batches that the browser asks for, so it also finishes on slow, cheap hosting.
 *
 * @package ShipSEO
 */

defined( 'ABSPATH' ) || exit;

/** Runs a check. */
class ShipSEO_Scanner {

	const OPTION    = 'shipseo_scan';
	const MAX_PAGES = 200;
	const MAX_LINKS = 200;
	/** Seconds of work per batch. Well inside the 30 second limit most hosts use. */
	const BATCH = 8;

	/**
	 * The last check, finished or not.
	 *
	 * @return array|null
	 */
	public static function load() {
		$scan = get_option( self::OPTION );
		return is_array( $scan ) && isset( $scan['format'] ) && 1 === $scan['format'] ? $scan : null;
	}

	/**
	 * Save without loading it on every page view.
	 *
	 * @param array $scan State.
	 */
	public static function save( $scan ) {
		update_option( self::OPTION, $scan, false );
	}

	/**
	 * Start a check: list the pages and open the home page.
	 *
	 * @return array|WP_Error State, or why the site could not be opened.
	 */
	public static function start() {
		if ( ! class_exists( 'DOMDocument' ) ) {
			return new WP_Error( 'shipseo_dom', __( 'Your web host has switched off a standard part of PHP called "DOM", which ShipSEO needs to read pages. Ask them to enable the PHP DOM extension.', 'shipseo' ), array( 'status' => 500 ) );
		}
		list( $queue, $total ) = self::pages();
		$home                  = self::page( $queue[0] );
		if ( 200 !== $home['status'] || $home['stand_in'] ) {
			return self::home_error( $home );
		}
		$scan = array(
			'format'  => 1,
			'done'    => false,
			'started' => time(),
			'total'   => $total,
			'queue'   => $queue,
			'site'    => self::site(),
			'pages'   => array( $home ),
			'links'   => null,
			'broken'  => array(),
		);
		self::save( $scan );
		return $scan;
	}

	/**
	 * Do the next few seconds of work.
	 *
	 * @param array $scan State.
	 * @return array State.
	 */
	public static function step( $scan ) {
		$until = microtime( true ) + self::BATCH;
		while ( ! $scan['done'] && microtime( true ) < $until ) {
			$next = count( $scan['pages'] );
			if ( $next < count( $scan['queue'] ) ) {
				$scan['pages'][] = self::page( $scan['queue'][ $next ] );
				continue;
			}
			if ( null === $scan['links'] ) {
				$scan['links'] = self::links_to_check( $scan['pages'] );
			}
			if ( $scan['links'] ) {
				$link   = array_shift( $scan['links'] );
				$status = self::link_status( $link['url'] );
				if ( 404 === $status || 410 === $status ) {
					$scan['broken'][] = $link + array( 'status' => $status );
				}
				continue;
			}
			// The link lists are only needed to get this far, and are the bulkiest part.
			foreach ( $scan['pages'] as $i => $page ) {
				$scan['pages'][ $i ]['links'] = array();
			}
			$scan['done']     = true;
			$scan['finished'] = time();
		}
		self::save( $scan );
		return $scan;
	}

	/**
	 * Open some pages again after a fix, and refresh the facts about the site.
	 *
	 * @param array $scan    Finished check.
	 * @param int[] $indexes Pages to open again.
	 * @return array State.
	 */
	public static function recheck( $scan, $indexes ) {
		$scan['site'] = self::site();
		foreach ( array_slice( array_unique( $indexes ), 0, 10 ) as $i ) {
			if ( ! isset( $scan['queue'][ $i ] ) ) {
				continue;
			}
			$page = self::page( $scan['queue'][ $i ], true );
			// A page that failed to open this once is not proof of anything, so keep what we knew.
			if ( $page['status'] && 'security' !== $page['stand_in'] ) {
				$page['links']       = array();
				$scan['pages'][ $i ] = $page;
			}
		}
		self::save( $scan );
		return $scan;
	}

	/**
	 * Which pages to check: the home page, then pages, then posts, products and the rest, newest first.
	 *
	 * @return array Queue and the number of public pages in total.
	 */
	private static function pages() {
		$front = 'page' === get_option( 'show_on_front' ) ? (int) get_option( 'page_on_front' ) : 0;
		$queue = array(
			array(
				'url'  => home_url( '/' ),
				'id'   => $front,
				'home' => true,
			),
		);
		/**
		 * How many pages one check opens.
		 *
		 * @param int $max Default 200.
		 */
		$max   = max( 1, (int) apply_filters( 'shipseo_max_pages', self::MAX_PAGES ) );
		// Page builders keep their templates as "public" posts that are left out of search. Those are parts, not pages.
		$types = get_post_types(
			array(
				'public'              => true,
				'exclude_from_search' => false,
			)
		);
		$types = array_values( array_diff( $types, array( 'attachment' ) ) );
		$types = array_values( array_filter( $types, 'is_post_type_viewable' ) );
		$total = 1;
		$skip  = self::shop_steps();
		foreach ( array( array( 'page' ), array_values( array_diff( $types, array( 'page' ) ) ) ) as $group ) {
			if ( ! $group ) {
				continue;
			}
			$query  = new WP_Query(
				array(
					'post_type'              => $group,
					'post_status'            => 'publish',
					'has_password'           => false,
					'posts_per_page'         => $max + 1,
					'orderby'                => 'modified',
					'order'                  => 'DESC',
					'fields'                 => 'ids',
					'ignore_sticky_posts'    => true,
					'update_post_meta_cache' => false,
					'update_post_term_cache' => false,
				)
			);
			$total += (int) $query->found_posts;
			foreach ( $query->posts as $id ) {
				if ( $id === $front || in_array( $id, $skip, true ) ) {
					--$total;
					continue;
				}
				$url = get_permalink( $id );
				if ( $url && count( $queue ) < $max && ShipSEO_Reader::same_site( $url, home_url( '/' ) ) ) {
					$queue[] = array(
						'url'  => $url,
						'id'   => $id,
						'home' => false,
					);
				}
			}
		}
		return array( $queue, $total );
	}

	/**
	 * A shop's basket, checkout and account pages. WooCommerce keeps them out of Google on purpose, so nothing on
	 * them is a problem to fix.
	 *
	 * @return int[]
	 */
	private static function shop_steps() {
		return function_exists( 'wc_get_page_id' ) ? array_map( 'intval', array_map( 'wc_get_page_id', array( 'cart', 'checkout', 'myaccount' ) ) ) : array();
	}

	/**
	 * Facts about the whole site.
	 *
	 * @return array
	 */
	private static function site() {
		$home   = home_url( '/' );
		$path   = wp_parse_url( $home, PHP_URL_PATH );
		$robots = self::fetch( self::root() . '/robots.txt' );
		$raw    = 200 === $robots['status'] && false === stripos( $robots['type'], 'html' ) ? $robots['body'] : null;

		return array(
			'hidden'      => ! get_option( 'blog_public' ),
			'path'        => $path ? $path : '/',
			'https'       => 0 === stripos( $home, 'https://' ) || 'local' === wp_get_environment_type(),
			'plain_links' => ! get_option( 'permalink_structure' ),
			'robots'      => $raw,
			'sitemap'     => self::has_sitemap( (string) $raw ),
		);
	}

	/**
	 * Scheme and host of the site, without any folder it is installed in.
	 *
	 * @return string
	 */
	private static function root() {
		$p = wp_parse_url( home_url( '/' ) );
		return $p['scheme'] . '://' . $p['host'] . ( isset( $p['port'] ) ? ':' . $p['port'] : '' );
	}

	/**
	 * Is there a sitemap at any of the usual addresses?
	 *
	 * @param string $robots Contents of robots.txt.
	 * @return bool
	 */
	private static function has_sitemap( $robots ) {
		if ( ! get_option( 'blog_public' ) ) {
			return false;
		}
		$tries = array_slice( ShipSEO_Robots::sitemaps( $robots ), 0, 3 );
		foreach ( array( '/wp-sitemap.xml', '/sitemap_index.xml', '/sitemap.xml', '/?sitemap=index' ) as $path ) {
			$tries[] = home_url( $path );
		}
		foreach ( array_unique( $tries ) as $url ) {
			if ( ! ShipSEO_Reader::same_site( $url, home_url( '/' ) ) ) {
				continue;
			}
			$got = self::fetch( $url );
			if ( 200 === $got['status'] && preg_match( '/<(?:[a-z0-9]+:)?(urlset|sitemapindex)\b/i', $got['body'] ) ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Open one page and read it.
	 *
	 * @param array $item  Queue entry.
	 * @param bool  $fresh Ask page caches for a new copy.
	 * @return array Page facts.
	 */
	private static function page( $item, $fresh = false ) {
		// Page caches treat an address they have not seen before as a new page, so this shows the change straight away.
		$got  = self::fetch( $fresh ? add_query_arg( 'shipseo_recheck', time(), $item['url'] ) : $item['url'] );
		$page = array(
			'url'           => $item['url'],
			'post_id'       => $item['id'],
			'home'          => $item['home'],
			'status'        => $got['status'],
			'error'         => $got['error'],
			'header_robots' => $got['robots'],
			'stand_in'      => ShipSEO_Reader::stand_in( $got['body'] ),
			'starter'       => self::is_starter( $item ),
		);
		return $page + ShipSEO_Reader::read( 200 === $got['status'] ? $got['body'] : '<html></html>', $item['url'] );
	}

	/**
	 * Is this the example post or page WordPress created, still untouched?
	 *
	 * @param array $item Queue entry.
	 * @return bool
	 */
	private static function is_starter( $item ) {
		$post = $item['id'] && ! $item['home'] ? get_post( $item['id'] ) : null;
		return $post && in_array( $post->post_name, array( 'hello-world', 'sample-page' ), true ) && in_array( $post->post_title, array( 'Hello world!', 'Sample Page' ), true );
	}

	/**
	 * Fetch an address on this site.
	 *
	 * @param string $url    Address.
	 * @param string $method GET or HEAD.
	 * @return array status (0 when there was no answer), body, type, robots header and error.
	 */
	private static function fetch( $url, $method = 'GET' ) {
		$out = array(
			'status' => 0,
			'body'   => '',
			'type'   => '',
			'robots' => '',
			'error'  => '',
		);
		for ( $hop = 0; $hop < 5; $hop++ ) {
			$response = wp_remote_request(
				$url,
				array(
					'method'              => $method,
					'timeout'             => 10,
					'redirection'         => 0,
					'limit_response_size' => 3 * MB_IN_BYTES,
					'headers'             => array( 'Cache-Control' => 'no-cache' ),
					/** This filter is documented in wp-includes/class-wp-http-streams.php */
					'sslverify'           => apply_filters( 'https_local_ssl_verify', false ), // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- WordPress's own filter for a site calling itself.
				)
			);
			if ( is_wp_error( $response ) ) {
				$out['error'] = $response->get_error_message();
				return $out;
			}
			$out['status'] = (int) wp_remote_retrieve_response_code( $response );
			$to            = wp_remote_retrieve_header( $response, 'location' );
			$to            = is_array( $to ) ? end( $to ) : $to;
			$to            = $to ? ShipSEO_Reader::absolute( $to, $url ) : null;
			if ( $out['status'] < 300 || $out['status'] >= 400 || ! $to || ! ShipSEO_Reader::same_site( $to, home_url( '/' ) ) ) {
				break;
			}
			$url = $to;
		}
		$robots        = wp_remote_retrieve_header( $response, 'x-robots-tag' );
		$out['robots'] = is_array( $robots ) ? implode( ', ', $robots ) : (string) $robots;
		$type          = wp_remote_retrieve_header( $response, 'content-type' );
		$out['type']   = is_array( $type ) ? (string) end( $type ) : (string) $type;
		$out['body']   = wp_remote_retrieve_body( $response );
		return $out;
	}

	/**
	 * Links between pages that the check has not already opened.
	 *
	 * @param array[] $pages Page facts.
	 * @return array[] Each with url and the pages it is on.
	 */
	private static function links_to_check( $pages ) {
		$known = array();
		foreach ( $pages as $page ) {
			$known[ untrailingslashit( $page['url'] ) ] = true;
		}
		$links = array();
		foreach ( $pages as $i => $page ) {
			foreach ( $page['links'] as $url ) {
				$key = untrailingslashit( $url );
				if ( isset( $known[ $key ] ) || ! self::safe_link( $url ) ) {
					continue;
				}
				if ( ! isset( $links[ $key ] ) ) {
					if ( count( $links ) >= self::MAX_LINKS ) {
						continue;
					}
					$links[ $key ] = array(
						'url'   => $url,
						'pages' => array(),
					);
				}
				$links[ $key ]['pages'][] = $i;
			}
		}
		return array_values( $links );
	}

	/**
	 * Only follow plain page and file links. A link with a query can do something, such as add to a basket.
	 *
	 * @param string $url Address.
	 * @return bool
	 */
	private static function safe_link( $url ) {
		return false === strpos( $url, '?' ) && ! preg_match( '#/(wp-admin|wp-json|cdn-cgi)(/|$)|/(wp-[a-z-]+|xmlrpc)\.php|/feed/?$#i', $url );
	}

	/**
	 * Status of a link, asking for the headers only.
	 *
	 * @param string $url Address.
	 * @return int
	 */
	private static function link_status( $url ) {
		$status = self::fetch( $url, 'HEAD' )['status'];
		// Some servers answer HEAD wrongly, so confirm before calling a link broken.
		return 404 === $status || 410 === $status ? self::fetch( $url )['status'] : $status;
	}

	/**
	 * Why the home page could not be opened, in words that say what to do.
	 *
	 * @param array $home Page facts.
	 * @return WP_Error
	 */
	private static function home_error( $home ) {
		$status = $home['status'];
		if ( 'security' === $home['stand_in'] ) {
			$message = __( 'Your web host is showing your site a "checking your browser" page instead of your home page, so ShipSEO cannot read it. Some free hosts do this to every program, and it can stop search engines too. Ask your host to let your own server open your site, then check again.', 'shipseo' );
		} elseif ( 401 === $status ) {
			$message = __( 'Your site is behind a password, so ShipSEO (and Google) cannot see it. Remove the password when you are ready to launch, then check again.', 'shipseo' );
		} elseif ( 503 === $status || 'coming-soon' === $home['stand_in'] ) {
			$message = __( 'Your site is in maintenance or "coming soon" mode. Switch that off, then check again.', 'shipseo' );
		} elseif ( 403 === $status ) {
			$message = __( 'Something is stopping your site from opening its own pages, usually a security plugin or firewall. Allow your own server\'s address in its settings, then check again.', 'shipseo' );
		} elseif ( $status ) {
			/* translators: %d: HTTP status code. */
			$message = sprintf( __( 'Your home page did not open properly (error %d). Fix that first, then check again.', 'shipseo' ), $status );
		} else {
			/* translators: %s: technical error message. */
			$message = sprintf( __( 'Your web host is stopping your site from opening its own pages. Tools > Site Health usually shows this as a "loopback request" problem. Send your host this message: %s', 'shipseo' ), $home['error'] );
		}
		return new WP_Error( 'shipseo_home', $message, array( 'status' => 502 ) );
	}
}
