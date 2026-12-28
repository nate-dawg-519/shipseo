<?php
/**
 * The ShipSEO screen in the dashboard.
 *
 * @package ShipSEO
 */

defined( 'ABSPATH' ) || exit;

/** Admin screen. */
class ShipSEO_Admin {

	/** Register hooks. */
	public static function init() {
		add_action( 'admin_menu', array( __CLASS__, 'menu' ) );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'assets' ) );
		add_filter( 'plugin_action_links_' . plugin_basename( SHIPSEO_FILE ), array( __CLASS__, 'link' ) );
	}

	/** Add the menu item. */
	public static function menu() {
		add_menu_page( 'ShipSEO', 'ShipSEO', 'manage_options', 'shipseo', array( __CLASS__, 'screen' ), 'dashicons-search', 81 );
	}

	/**
	 * Add a link on the Plugins screen, where people look straight after installing.
	 *
	 * @param string[] $links Links.
	 * @return string[]
	 */
	public static function link( $links ) {
		array_unshift( $links, sprintf( '<a href="%s">%s</a>', esc_url( admin_url( 'admin.php?page=shipseo' ) ), esc_html__( 'Check my site', 'shipseo' ) ) );
		return $links;
	}

	/**
	 * Load the script and styles on this screen only.
	 *
	 * @param string $hook Screen.
	 */
	public static function assets( $hook ) {
		if ( 'toplevel_page_shipseo' !== $hook ) {
			return;
		}
		wp_enqueue_style( 'shipseo', plugins_url( 'assets/admin.css', SHIPSEO_FILE ), array(), SHIPSEO_VERSION );
		wp_enqueue_script( 'shipseo', plugins_url( 'assets/admin.js', SHIPSEO_FILE ), array( 'wp-api-fetch', 'wp-i18n', 'wp-a11y' ), SHIPSEO_VERSION, true );
		wp_set_script_translations( 'shipseo', 'shipseo' );
		$days = array();
		foreach ( ShipSEO_Business::DAYS as $day ) {
			$days[] = array( $day, ShipSEO_Business::day_name( $day ) );
		}
		$data = array(
			'report' => ShipSEO_Report::build( ShipSEO_Scanner::load() ),
			'types'  => ShipSEO_Business::types(),
			'days'   => $days,
			'site'   => home_url( '/' ),
		);
		wp_add_inline_script( 'shipseo', 'window.shipseo = ' . wp_json_encode( $data, JSON_HEX_TAG ) . ';', 'before' );
	}

	/** Print the empty screen; the script fills it in. */
	public static function screen() {
		?>
		<div class="wrap shipseo">
			<h1>ShipSEO</h1>
			<div id="shipseo-app">
				<noscript><?php esc_html_e( 'ShipSEO needs JavaScript switched on in your browser.', 'shipseo' ); ?></noscript>
			</div>
		</div>
		<?php
	}
}
