<?php
/**
 * What ShipSEO adds to public pages. Nothing at all until the owner applies a fix that needs it.
 *
 * @package ShipSEO
 */

defined( 'ABSPATH' ) || exit;

/** Front end output. */
class ShipSEO_Output {

	/** Register hooks. */
	public static function init() {
		add_filter( 'pre_get_document_title', array( __CLASS__, 'title' ), 20 );
		add_action( 'wp_head', array( __CLASS__, 'head' ), 2 );
	}

	/**
	 * Which page this is: a post id, 0 for a home page listing posts, or null for anything else.
	 *
	 * @return int|null
	 */
	private static function target() {
		if ( is_paged() ) {
			return null;
		}
		if ( is_front_page() && is_home() ) {
			return 0;
		}
		// WooCommerce shows the shop page as an archive, but it is still a page the owner edits.
		if ( function_exists( 'is_shop' ) && is_shop() && function_exists( 'wc_get_page_id' ) ) {
			$shop = (int) wc_get_page_id( 'shop' );
			return $shop > 0 ? $shop : null;
		}
		return is_singular() || is_home() ? (int) get_queried_object_id() : null;
	}

	/**
	 * A field ShipSEO keeps itself. Empty when another SEO plugin is in charge.
	 *
	 * @param string $field title or description.
	 * @return string
	 */
	private static function own( $field ) {
		$target = self::target();
		return null === $target || '' !== ShipSEO_Seo_Fields::plugin() ? '' : ShipSEO_Seo_Fields::get( $target, $field );
	}

	/**
	 * Use the owner's title.
	 *
	 * @param string $title Title so far.
	 * @return string
	 */
	public static function title( $title ) {
		$own = self::own( 'title' );
		return '' === $own ? $title : esc_html( $own );
	}

	/** Print tags in the page head. */
	public static function head() {
		$description = self::own( 'description' );
		if ( '' !== $description ) {
			printf( '<meta name="description" content="%s">' . "\n", esc_attr( $description ) );
		}
		if ( get_option( 'shipseo_social' ) && '' === ShipSEO_Seo_Fields::plugin() && null !== self::target() && ! post_password_required() ) {
			self::social( $description );
		}
		$business = get_option( 'shipseo_business' );
		if ( is_array( $business ) && is_front_page() && ! is_paged() ) {
			// JSON_HEX_TAG keeps a stray </script> in a business name from ending the block early.
			wp_print_inline_script_tag( wp_json_encode( ShipSEO_Business::schema( $business ), JSON_HEX_TAG | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ), array( 'type' => 'application/ld+json' ) );
		}
	}

	/**
	 * Tags that decide how a shared link looks.
	 *
	 * @param string $description Meta description, if ShipSEO holds one.
	 */
	private static function social( $description ) {
		$id   = (int) self::target();
		$tags = array(
			'og:type'      => is_singular( 'post' ) ? 'article' : 'website',
			'og:site_name' => wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES ),
			'og:title'     => wp_specialchars_decode( wp_get_document_title(), ENT_QUOTES ),
			'og:url'       => is_front_page() ? home_url( '/' ) : get_permalink( $id ),
		);
		if ( '' === $description && $id ) {
			$description = self::summary( $id );
		}
		if ( '' === $description && is_front_page() ) {
			$description = wp_specialchars_decode( get_bloginfo( 'description' ), ENT_QUOTES );
		}
		$tags['og:description'] = $description;
		$image                  = $id ? get_the_post_thumbnail_url( $id, 'large' ) : '';
		if ( ! $image && $id && preg_match( '/\bwp-image-(\d+)\b/', get_post( $id )->post_content, $m ) ) {
			$image = wp_get_attachment_image_url( (int) $m[1], 'large' );
		}
		$large = (bool) $image;
		if ( ! $image ) {
			$image = wp_get_attachment_image_url( (int) get_theme_mod( 'custom_logo' ), 'full' );
		}
		if ( ! $image ) {
			$image = get_site_icon_url( 512 );
		}
		$tags['og:image'] = $image;
		foreach ( array_filter( $tags ) as $property => $content ) {
			printf( '<meta property="%s" content="%s">' . "\n", esc_attr( $property ), 'og:url' === $property || 'og:image' === $property ? esc_url( $content ) : esc_attr( $content ) );
		}
		printf( '<meta name="twitter:card" content="%s">' . "\n", $large ? 'summary_large_image' : 'summary' );
	}

	/**
	 * A short summary from the page's own words.
	 *
	 * @param int $id Post.
	 * @return string
	 */
	private static function summary( $id ) {
		$post = get_post( $id );
		$text = $post->post_excerpt ? $post->post_excerpt : strip_shortcodes( excerpt_remove_blocks( $post->post_content ) );
		// A space before each tag stops the last word of one paragraph running into the first word of the next.
		$text = wp_strip_all_tags( str_replace( '<', ' <', $text ), true );
		return trim( wp_html_excerpt( wp_specialchars_decode( preg_replace( '/\s+/', ' ', $text ), ENT_QUOTES ), 155, '...' ) );
	}
}
