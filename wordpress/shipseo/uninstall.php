<?php
/**
 * Removes everything ShipSEO stored when the plugin is deleted.
 * Fixes written to WordPress itself (picture descriptions, the search visibility setting, fields owned by
 * another SEO plugin) stay, because they belong to the site.
 *
 * @package ShipSEO
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

/** Remove ShipSEO's data from the current site. */
function shipseo_uninstall_site() {
	foreach ( array( 'shipseo_scan', 'shipseo_changes', 'shipseo_business', 'shipseo_home', 'shipseo_social' ) as $shipseo_option ) {
		delete_option( $shipseo_option );
	}
	delete_post_meta_by_key( '_shipseo_title' );
	delete_post_meta_by_key( '_shipseo_description' );
}

if ( is_multisite() ) {
	foreach ( get_sites(
		array(
			'fields' => 'ids',
			'number' => 0,
		)
	) as $shipseo_site ) {
		switch_to_blog( $shipseo_site );
		shipseo_uninstall_site();
		restore_current_blog();
	}
} else {
	shipseo_uninstall_site();
}
