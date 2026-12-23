<?php
/**
 * The addresses the ShipSEO screen talks to. Administrators only.
 *
 * @package ShipSEO
 */

defined( 'ABSPATH' ) || exit;

/** REST routes. */
class ShipSEO_Rest {

	/** Register hooks. */
	public static function init() {
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
	}

	/** Register routes. */
	public static function routes() {
		$routes = array(
			'/report' => array( 'GET', 'report', array() ),
			'/start'  => array( 'POST', 'start', array() ),
			'/step'   => array( 'POST', 'step', array() ),
			'/fix'    => array(
				'POST',
				'fix',
				array(
					'type'  => array(
						'type'     => 'string',
						'required' => true,
						'enum'     => array( 'visibility', 'social', 'business', 'title', 'description', 'alt', 'bin' ),
					),
					'post'  => array(
						'type'    => 'integer',
						'default' => 0,
						'minimum' => 0,
					),
					'value' => array(
						'type'    => array( 'string', 'object' ),
						'default' => '',
					),
				),
			),
			'/verify' => array(
				'POST',
				'verify',
				array(
					'type'  => array(
						'type'     => 'string',
						'required' => true,
					),
					'post'  => array(
						'type'    => 'integer',
						'default' => 0,
					),
					'check' => array(
						'type'    => 'string',
						'default' => '',
					),
					'pages' => array(
						'type'     => 'array',
						'items'    => array( 'type' => 'integer' ),
						'maxItems' => 200,
						'default'  => array(),
					),
				),
			),
			'/undo'   => array(
				'POST',
				'undo',
				array(
					'id' => array(
						'type'     => 'string',
						'required' => true,
					),
				),
			),
		);
		foreach ( $routes as $path => $route ) {
			register_rest_route(
				'shipseo/v1',
				$path,
				array(
					'methods'             => $route[0],
					'callback'            => array( __CLASS__, $route[1] ),
					'permission_callback' => array( __CLASS__, 'allowed' ),
					'args'                => $route[2],
				)
			);
		}
	}

	/**
	 * Administrators only: the fixes include site settings.
	 *
	 * @return bool
	 */
	public static function allowed() {
		return current_user_can( 'manage_options' );
	}

	/**
	 * The last report.
	 *
	 * @return array
	 */
	public static function report() {
		return array( 'report' => ShipSEO_Report::build( ShipSEO_Scanner::load() ) );
	}

	/**
	 * Start a check.
	 *
	 * @return array|WP_Error
	 */
	public static function start() {
		$scan = ShipSEO_Scanner::start();
		return is_wp_error( $scan ) ? $scan : self::progress( $scan );
	}

	/**
	 * Carry on with a check.
	 *
	 * @return array|WP_Error
	 */
	public static function step() {
		$scan = ShipSEO_Scanner::load();
		if ( ! $scan ) {
			return new WP_Error( 'shipseo_none', __( 'Please start a new check.', 'shipseo' ), array( 'status' => 409 ) );
		}
		return self::progress( ShipSEO_Scanner::step( $scan ) );
	}

	/**
	 * Apply a fix.
	 *
	 * Checking that it worked is a second request on purpose: Yoast SEO and most caching plugins do their part
	 * as this request ends, so opening the page now would show the old version.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return array|WP_Error
	 */
	public static function fix( $request ) {
		$type = $request['type'];
		$post = (int) $request['post'];
		$scan = ShipSEO_Scanner::load();
		if ( ! $scan || ! $scan['done'] ) {
			return new WP_Error( 'shipseo_none', __( 'Please run a check first.', 'shipseo' ), array( 'status' => 409 ) );
		}
		$pages  = self::affected( $scan, $type, $post );
		$result = ShipSEO_Fixes::apply( $type, $post, $request['value'] );
		return is_wp_error( $result ) ? $result : self::changed( $type, $post, $pages );
	}

	/**
	 * Undo a fix.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return array|WP_Error
	 */
	public static function undo( $request ) {
		$change = ShipSEO_Fixes::undo( $request['id'] );
		if ( is_wp_error( $change ) ) {
			return $change;
		}
		$scan  = ShipSEO_Scanner::load();
		$pages = array();
		if ( $scan ) {
			$pages = 'alt' === $change['type'] ? self::showing( $scan, $change['post'] ) : self::affected( $scan, $change['type'], $change['post'] );
		}
		return self::changed( $change['type'], $change['post'], $pages );
	}

	/**
	 * Open the changed pages again and say whether the problem has gone.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return array|WP_Error
	 */
	public static function verify( $request ) {
		$scan = ShipSEO_Scanner::load();
		if ( ! $scan || ! $scan['done'] ) {
			return new WP_Error( 'shipseo_none', __( 'Please run a check first.', 'shipseo' ), array( 'status' => 409 ) );
		}
		$pages = array_map( 'intval', $request['pages'] );
		$scan  = ShipSEO_Scanner::recheck( $scan, $pages );
		return array(
			'fixed'  => ! self::still_there( $scan, $request['check'], $request['type'], (int) $request['post'], $pages ),
			'report' => ShipSEO_Report::build( $scan ),
		);
	}

	/**
	 * What the screen needs for the follow up request.
	 *
	 * @param string $type  Fix.
	 * @param int    $post  Post.
	 * @param int[]  $pages Pages it changed, as positions in the check.
	 * @return array
	 */
	private static function changed( $type, $post, $pages ) {
		return array(
			'type'   => $type,
			'post'   => $post,
			'pages'  => $pages,
			'rescan' => self::site_wide( $type ),
		);
	}

	/**
	 * Does this fix change every page?
	 *
	 * @param string $type Fix.
	 * @return bool
	 */
	private static function site_wide( $type ) {
		return 'visibility' === $type || 'social' === $type;
	}

	/**
	 * How far a check has got, and the report once it is done.
	 *
	 * @param array $scan State.
	 * @return array
	 */
	private static function progress( $scan ) {
		return array(
			'done'   => count( $scan['pages'] ),
			'total'  => count( $scan['queue'] ),
			'links'  => ! $scan['done'] && count( $scan['pages'] ) === count( $scan['queue'] ),
			'report' => ShipSEO_Report::build( $scan ),
		);
	}

	/**
	 * Pages a fix changes, as positions in the check.
	 *
	 * @param array  $scan State.
	 * @param string $type Fix.
	 * @param int    $post Post.
	 * @return int[]
	 */
	private static function affected( $scan, $type, $post ) {
		// These change every page. The home page is the proof; the screen then runs a whole new check.
		if ( self::site_wide( $type ) || 'business' === $type ) {
			return array( 0 );
		}
		$out = array();
		foreach ( $scan['pages'] as $i => $page ) {
			if ( 'alt' === $type ) {
				foreach ( $page['images'] as $image ) {
					if ( ShipSEO_Report::attachment( $image ) === $post ) {
						$out[] = $i;
						break;
					}
				}
			} elseif ( $page['post_id'] === $post && ( $post || $page['home'] ) ) {
				$out[] = $i;
			}
		}
		return $out;
	}

	/**
	 * Pages whose own content holds a picture.
	 *
	 * @param array $scan       State.
	 * @param int   $attachment Picture.
	 * @return int[]
	 */
	private static function showing( $scan, $attachment ) {
		$out = array();
		foreach ( $scan['pages'] as $i => $page ) {
			if ( $page['post_id'] && false !== strpos( (string) get_post_field( 'post_content', $page['post_id'] ), 'wp-image-' . $attachment ) ) {
				$out[] = $i;
			}
		}
		return $out;
	}

	/**
	 * Is the problem the owner just fixed still on the page?
	 *
	 * @param array  $scan  State after the pages were opened again.
	 * @param string $check Check id.
	 * @param string $type  Fix.
	 * @param int    $post  Post.
	 * @param int[]  $pages Pages the fix changed.
	 * @return bool
	 */
	private static function still_there( $scan, $check, $type, $post, $pages ) {
		$found = ShipSEO_Report::problems( $scan );
		foreach ( isset( $found[ $check ] ) ? $found[ $check ] : array() as $problem ) {
			if ( 'alt' === $type ) {
				if ( ShipSEO_Report::attachment( $problem['data'] ) === $post ) {
					return true;
				}
			} elseif ( 'social' === $type ) {
				// The tags are there; a page can still lack a picture, which only the owner can add.
				if ( in_array( 'title', $problem['data']['missing'], true ) && in_array( $problem['page'], $pages, true ) ) {
					return true;
				}
			} elseif ( null === $problem['page'] || in_array( $problem['page'], $pages, true ) ) {
				return true;
			}
		}
		return false;
	}
}
