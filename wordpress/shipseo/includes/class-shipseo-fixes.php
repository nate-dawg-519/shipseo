<?php
/**
 * Applies a fix the owner asked for, remembers what was there before, and can put it back.
 *
 * @package ShipSEO
 */

defined( 'ABSPATH' ) || exit;

/** Fixes and undo. */
class ShipSEO_Fixes {

	const OPTION = 'shipseo_changes';
	const KEEP   = 200;

	/**
	 * Apply a fix.
	 *
	 * @param string $type  visibility, social, business, title, description, alt or bin.
	 * @param int    $post  Post or attachment, 0 for the site or a home page that lists posts.
	 * @param mixed  $value New text or business details.
	 * @return true|WP_Error
	 */
	public static function apply( $type, $post, $value ) {
		if ( $post && ! current_user_can( 'bin' === $type ? 'delete_post' : 'edit_post', $post ) ) {
			return self::error( __( 'You are not allowed to change that page.', 'shipseo' ), 403 );
		}
		$label = $post ? wp_specialchars_decode( get_the_title( $post ), ENT_QUOTES ) : __( 'Home page', 'shipseo' );

		switch ( $type ) {
			case 'visibility':
				$before = get_option( 'blog_public' );
				update_option( 'blog_public', 1 );
				return self::remember( $type, 0, $before, 1, __( 'Let search engines show your site', 'shipseo' ) );

			case 'social':
				update_option( 'shipseo_social', 1 );
				return self::remember( $type, 0, 0, 1, __( 'Added sharing details to your pages', 'shipseo' ) );

			case 'business':
				$clean = ShipSEO_Business::clean( $value );
				if ( is_wp_error( $clean ) ) {
					return $clean;
				}
				$before = get_option( 'shipseo_business', null );
				update_option( 'shipseo_business', $clean );
				return self::remember( $type, 0, $before, $clean, __( 'Added your business details for Google', 'shipseo' ) );

			case 'title':
			case 'description':
				if ( ! ShipSEO_Seo_Fields::writable( $post, $type ) ) {
					return self::error( __( 'Please change this in your SEO plugin.', 'shipseo' ) );
				}
				$text = self::text( $value );
				if ( '' === $text ) {
					return self::error( __( 'Please type some text first.', 'shipseo' ) );
				}
				$before = ShipSEO_Seo_Fields::get( $post, $type );
				ShipSEO_Seo_Fields::set( $post, $type, $text );
				self::clear_cache( $post );
				/* translators: %s: page name. */
				$note = 'title' === $type ? __( 'New title: %s', 'shipseo' ) : __( 'New description: %s', 'shipseo' );
				return self::remember( $type, $post, $before, $text, sprintf( $note, $label ) );

			case 'alt':
				$text = self::text( $value );
				if ( '' === $text ) {
					return self::error( __( 'Please type some text first.', 'shipseo' ) );
				}
				if ( 'attachment' !== get_post_type( $post ) ) {
					return self::error( __( 'That picture is not in your media library.', 'shipseo' ) );
				}
				$before = (string) get_post_meta( $post, '_wp_attachment_image_alt', true );
				update_post_meta( $post, '_wp_attachment_image_alt', wp_slash( $text ) );
				self::alt_in_pages( $post, '', $text );
				/* translators: %s: picture name. */
				return self::remember( $type, $post, $before, $text, sprintf( __( 'Described a picture: %s', 'shipseo' ), $label ) );

			case 'bin':
				if ( (int) get_option( 'page_on_front' ) === $post || ! in_array( get_post_field( 'post_name', $post ), array( 'hello-world', 'sample-page' ), true ) ) {
					return self::error( __( 'ShipSEO only removes the example pages WordPress made.', 'shipseo' ) );
				}
				// Deletes for good when a site has the Bin switched off, which could not be undone.
				if ( ! EMPTY_TRASH_DAYS ) {
					return self::error( __( 'The Bin is switched off on your site, so please delete this page yourself.', 'shipseo' ) );
				}
				if ( ! wp_trash_post( $post ) ) {
					return self::error( __( 'WordPress could not move that page to the Bin.', 'shipseo' ), 500 );
				}
				/* translators: %s: page name. */
				return self::remember( $type, $post, 'publish', 'trash', sprintf( __( 'Moved to the Bin: %s', 'shipseo' ), $label ) );
		}
		return self::error( __( 'Unknown fix.', 'shipseo' ) );
	}

	/**
	 * Put back what was there before.
	 *
	 * @param string $id Change.
	 * @return array|WP_Error The change that was undone.
	 */
	public static function undo( $id ) {
		$changes = get_option( self::OPTION, array() );
		$at      = array_search( $id, array_column( $changes, 'id' ), true );
		if ( false === $at || $changes[ $at ]['undone'] ) {
			return self::error( __( 'That change has already been undone.', 'shipseo' ) );
		}
		$c = $changes[ $at ];
		if ( $c['post'] && ! current_user_can( 'edit_post', $c['post'] ) ) {
			return self::error( __( 'You are not allowed to change that page.', 'shipseo' ), 403 );
		}
		if ( self::current( $c ) !== self::comparable( $c['after'] ) ) {
			return self::error( __( 'This has been changed again since, so ShipSEO has left it alone. Please edit it yourself.', 'shipseo' ), 409 );
		}
		switch ( $c['type'] ) {
			case 'visibility':
				update_option( 'blog_public', $c['before'] );
				break;
			case 'social':
				delete_option( 'shipseo_social' );
				break;
			case 'business':
				if ( null === $c['before'] ) {
					delete_option( 'shipseo_business' );
				} else {
					update_option( 'shipseo_business', $c['before'] );
				}
				break;
			case 'title':
			case 'description':
				ShipSEO_Seo_Fields::set( $c['post'], $c['type'], $c['before'] );
				self::clear_cache( $c['post'] );
				break;
			case 'alt':
				update_post_meta( $c['post'], '_wp_attachment_image_alt', wp_slash( $c['before'] ) );
				self::alt_in_pages( $c['post'], $c['after'], '' );
				break;
			case 'bin':
				wp_untrash_post( $c['post'] );
				wp_publish_post( $c['post'] );
				break;
		}
		$changes[ $at ]['undone'] = true;
		update_option( self::OPTION, $changes, false );
		return $c;
	}

	/**
	 * Changes for the report, newest first.
	 *
	 * @return array[]
	 */
	public static function history() {
		$out = array();
		foreach ( array_reverse( get_option( self::OPTION, array() ) ) as $c ) {
			$out[] = array(
				'id'     => $c['id'],
				'label'  => $c['label'],
				'when'   => wp_date( get_option( 'date_format' ), $c['time'] ),
				'undone' => $c['undone'],
			);
		}
		return $out;
	}

	/**
	 * The value a change touched, as it is now.
	 *
	 * @param array $c Change.
	 * @return string
	 */
	private static function current( $c ) {
		switch ( $c['type'] ) {
			case 'visibility':
				return self::comparable( get_option( 'blog_public' ) );
			case 'social':
				return self::comparable( get_option( 'shipseo_social' ) );
			case 'business':
				return self::comparable( get_option( 'shipseo_business' ) );
			case 'alt':
				return (string) get_post_meta( $c['post'], '_wp_attachment_image_alt', true );
			case 'bin':
				return (string) get_post_status( $c['post'] );
			default:
				return ShipSEO_Seo_Fields::writable( $c['post'], $c['type'] ) ? ShipSEO_Seo_Fields::get( $c['post'], $c['type'] ) : '';
		}
	}

	/**
	 * A value as text, so stored and current values compare fairly.
	 *
	 * @param mixed $value Value.
	 * @return string
	 */
	private static function comparable( $value ) {
		return is_scalar( $value ) ? (string) $value : (string) wp_json_encode( $value );
	}

	/**
	 * Copy a picture's description into the pages that show it.
	 *
	 * WordPress copies the description into a page when the picture is inserted, so changing the media library
	 * alone leaves existing pages as they were. Only pictures whose description is exactly $from are touched, and
	 * WordPress keeps a revision of every page it changes.
	 *
	 * @param int    $attachment Picture.
	 * @param string $from       Description to replace. Empty also matches a missing one.
	 * @param string $to         New description.
	 */
	private static function alt_in_pages( $attachment, $from, $to ) {
		// Elementor reads the media library, but keeps a finished copy of each page for a day. It makes a new one when this is gone.
		delete_post_meta_by_key( '_elementor_element_cache' );
		// Without this right WordPress would strip embeds and scripts from the page as it saves.
		if ( ! current_user_can( 'unfiltered_html' ) ) {
			return;
		}
		$scan = ShipSEO_Scanner::load();
		if ( ! $scan ) {
			return;
		}
		foreach ( array_filter( array_column( $scan['pages'], 'post_id' ) ) as $id ) {
			$post = get_post( $id );
			if ( ! $post || false === strpos( $post->post_content, 'wp-image-' . $attachment ) || ! current_user_can( 'edit_post', $id ) ) {
				continue;
			}
			$tags    = new WP_HTML_Tag_Processor( $post->post_content );
			$changed = false;
			while ( $tags->next_tag(
				array(
					'tag_name'   => 'img',
					'class_name' => 'wp-image-' . $attachment,
				)
			) ) {
				$alt = $tags->get_attribute( 'alt' );
				if ( ( is_string( $alt ) ? $alt : '' ) === $from ) {
					$tags->set_attribute( 'alt', $to );
					$changed = true;
				}
			}
			if ( $changed ) {
				wp_update_post(
					wp_slash(
						array(
							'ID'           => $id,
							'post_content' => $tags->get_updated_html(),
						)
					)
				);
			}
		}
	}

	/**
	 * Record a change so it can be undone.
	 *
	 * @param string $type   Fix.
	 * @param int    $post   Post.
	 * @param mixed  $before Old value.
	 * @param mixed  $after  New value.
	 * @param string $label  What happened, for people.
	 * @return true
	 */
	private static function remember( $type, $post, $before, $after, $label ) {
		$changes   = get_option( self::OPTION, array() );
		$changes[] = array(
			'id'     => wp_generate_uuid4(),
			'type'   => $type,
			'post'   => $post,
			'before' => $before,
			'after'  => $after,
			'label'  => $label,
			'time'   => time(),
			'undone' => false,
		);
		update_option( self::OPTION, array_slice( $changes, -self::KEEP ), false );
		return true;
	}

	/**
	 * Clean text from the form: one line, no tags, a sensible length.
	 *
	 * @param mixed $value Text.
	 * @return string
	 */
	private static function text( $value ) {
		return is_string( $value ) ? mb_substr( sanitize_text_field( $value ), 0, 500 ) : '';
	}

	/**
	 * Tell WordPress, and the page cache plugins that listen, that a page changed.
	 *
	 * @param int $post Post.
	 */
	private static function clear_cache( $post ) {
		if ( $post ) {
			clean_post_cache( $post );
		}
	}

	/**
	 * An error the owner can read.
	 *
	 * @param string $message Message.
	 * @param int    $status  HTTP status.
	 * @return WP_Error
	 */
	private static function error( $message, $status = 400 ) {
		return new WP_Error( 'shipseo_fix', $message, array( 'status' => $status ) );
	}
}
