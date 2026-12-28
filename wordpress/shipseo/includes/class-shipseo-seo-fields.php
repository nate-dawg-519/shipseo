<?php
/**
 * Titles and descriptions: where they live depends on which SEO plugin the site uses.
 *
 * When there is one, ShipSEO writes to that plugin's own fields, so nothing is stored twice and the text stays if
 * ShipSEO is removed. When there is none, ShipSEO keeps the text itself and adds it to the page.
 *
 * @package ShipSEO
 */

defined( 'ABSPATH' ) || exit;

/** Reads and writes SEO titles and descriptions. */
class ShipSEO_Seo_Fields {

	/**
	 * The SEO plugin in use, as a short key, or an empty string.
	 *
	 * @return string
	 */
	public static function plugin() {
		$known = array(
			'WPSEO_VERSION'             => 'yoast',
			'RANK_MATH_VERSION'         => 'rankmath',
			'SEOPRESS_VERSION'          => 'seopress',
			'AIOSEO_VERSION'            => 'aioseo',
			'THE_SEO_FRAMEWORK_VERSION' => 'tsf',
			'SLIM_SEO_VER'              => 'slim',
			'SQ_VERSION'                => 'squirrly',
		);
		foreach ( $known as $constant => $key ) {
			if ( defined( $constant ) ) {
				return 'rankmath' === $key && self::rank_math_asleep() ? '' : $key;
			}
		}
		return defined( 'AIOSEO_PHP_VERSION_DIR' ) || function_exists( 'aioseo' ) ? 'aioseo' : '';
	}

	/**
	 * Is Rank Math waiting for someone to finish or skip its welcome screen? Until then it adds nothing to any page.
	 *
	 * @return bool
	 */
	private static function rank_math_asleep() {
		return function_exists( 'rank_math' ) && isset( rank_math()->registration ) && ! empty( rank_math()->registration->invalid );
	}

	/**
	 * Its name, for people.
	 *
	 * @return string
	 */
	public static function plugin_name() {
		$names = array(
			'yoast'    => 'Yoast SEO',
			'rankmath' => 'Rank Math',
			'seopress' => 'SEOPress',
			'aioseo'   => 'All in One SEO',
			'tsf'      => 'The SEO Framework',
			'slim'     => 'Slim SEO',
			'squirrly' => 'Squirrly SEO',
		);
		$key   = self::plugin();
		return $key ? $names[ $key ] : '';
	}

	/**
	 * The post meta key for a field, or an empty string when ShipSEO should not write to this plugin.
	 *
	 * @param string $field title or description.
	 * @return string
	 */
	public static function meta_key( $field ) {
		$keys = array(
			''         => array(
				'title'       => '_shipseo_title',
				'description' => '_shipseo_description',
			),
			'yoast'    => array(
				'title'       => '_yoast_wpseo_title',
				'description' => '_yoast_wpseo_metadesc',
			),
			'rankmath' => array(
				'title'       => 'rank_math_title',
				'description' => 'rank_math_description',
			),
			'seopress' => array(
				'title'       => '_seopress_titles_title',
				'description' => '_seopress_titles_desc',
			),
		);
		$key  = self::plugin();
		return isset( $keys[ $key ][ $field ] ) ? $keys[ $key ][ $field ] : '';
	}

	/**
	 * Can ShipSEO change this field here? Post 0 is a home page that lists the latest posts.
	 *
	 * @param int    $post_id Post.
	 * @param string $field   title or description.
	 * @return bool
	 */
	public static function writable( $post_id, $field ) {
		if ( ! $post_id ) {
			return '' === self::plugin();
		}
		return '' !== self::meta_key( $field );
	}

	/**
	 * What is stored now. Not always what visitors see: an empty field falls back to the site's pattern.
	 *
	 * @param int    $post_id Post, or 0 for the home page.
	 * @param string $field   title or description.
	 * @return string
	 */
	public static function get( $post_id, $field ) {
		if ( ! $post_id ) {
			$home = get_option( 'shipseo_home', array() );
			return isset( $home[ $field ] ) ? $home[ $field ] : '';
		}
		return (string) get_post_meta( $post_id, self::meta_key( $field ), true );
	}

	/**
	 * Store a value, or clear it when empty.
	 *
	 * @param int    $post_id Post, or 0 for the home page.
	 * @param string $field   title or description.
	 * @param string $value   Plain text.
	 */
	public static function set( $post_id, $field, $value ) {
		if ( ! $post_id ) {
			$home           = get_option( 'shipseo_home', array() );
			$home[ $field ] = $value;
			update_option( 'shipseo_home', $home );
			return;
		}
		$key = self::meta_key( $field );
		if ( '' === $value ) {
			delete_post_meta( $post_id, $key );
		} else {
			update_post_meta( $post_id, $key, wp_slash( $value ) );
		}
	}
}
