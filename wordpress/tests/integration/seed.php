<?php
/**
 * Fills a new WordPress site with a small roofing business, and a shop when WooCommerce is there.
 * Run with: wp eval-file seed.php "Yoast SEO", or "" for no SEO plugin. Prints what drive.php needs, as JSON.
 */

/** Publish something. */
function seed_post( $title, $content, $args = array() ) {
	$id = wp_insert_post(
		$args + array(
			'post_title'   => $title,
			'post_content' => $content,
			'post_status'  => 'publish',
			'post_type'    => 'page',
			'post_author'  => 1,
		),
		true
	);
	if ( is_wp_error( $id ) ) {
		WP_CLI::error( $id );
	}
	return $id;
}

update_option( 'blogname', 'Hartley Roofing' );
update_option( 'blogdescription', 'Roofers in Leeds since 1998' );
update_option( 'blog_public', 0 );
// Open the shop: WooCommerce hides a new one from visitors.
update_option( 'woocommerce_coming_soon', 'no' );
if ( 'Rank Math' === $args[0] ) {
	// The "skip" button on its welcome screen.
	update_option( 'rank_math_registration_skip', 1 );
}

$file  = wp_upload_bits( 'roof.png', null, base64_decode( 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' ) );
$image = wp_insert_attachment(
	array(
		'post_title'     => 'roof',
		'post_mime_type' => 'image/png',
	),
	$file['file']
);
$words = str_repeat( 'We repair and replace slate and tile roofs across Leeds, from one slipped tile to a whole new roof. ', 8 );
$text  = '<!-- wp:paragraph --><p>' . $words . '</p><!-- /wp:paragraph -->';
$photo = '<!-- wp:image {"id":' . $image . '} --><figure class="wp-block-image"><img src="' . esc_url( $file['url'] ) . '" alt="" class="wp-image-' . $image . '"/></figure><!-- /wp:image -->';

$seed = array(
	'image'    => $image,
	'home'     => seed_post( 'Home', $text ),
	'services' => seed_post( 'Services', $text . $photo ),
);
update_option( 'show_on_front', 'page' );
update_option( 'page_on_front', $seed['home'] );

if ( class_exists( 'WooCommerce' ) ) {
	WC_Install::create_pages();
	$product = new WC_Product_Simple();
	$product->set_name( 'Welsh roof slate' );
	$product->set_regular_price( '4.50' );
	$product->set_description( $words );
	$product->set_image_id( $image );
	$seed['product'] = $product->save();
	$seed['shop']    = wc_get_page_id( 'shop' );
	$seed['private'] = array( wc_get_page_id( 'cart' ), wc_get_page_id( 'checkout' ), wc_get_page_id( 'myaccount' ) );
}

if ( defined( 'ELEMENTOR_VERSION' ) ) {
	$seed['built'] = seed_post( 'Built with Elementor', '' );
	$widget        = function ( $id, $type, $settings ) {
		return array(
			'id'         => $id,
			'elType'     => 'widget',
			'widgetType' => $type,
			'settings'   => $settings,
			'elements'   => array(),
		);
	};
	$data          = array(
		array(
			'id'       => 'aaaaaa1',
			'elType'   => 'container',
			'settings' => array(),
			'elements' => array(
				$widget( 'aaaaaa2', 'text-editor', array( 'editor' => '<p>' . $words . '</p>' ) ),
				$widget(
					'aaaaaa3',
					'image',
					array(
						'image' => array(
							'id'  => $image,
							'url' => $file['url'],
						),
					)
				),
			),
		),
	);
	update_post_meta( $seed['built'], '_elementor_edit_mode', 'builder' );
	update_post_meta( $seed['built'], '_elementor_template_type', 'wp-page' );
	update_post_meta( $seed['built'], '_elementor_version', ELEMENTOR_VERSION );
	update_post_meta( $seed['built'], '_elementor_data', wp_slash( wp_json_encode( $data ) ) );
}

list( $seed['password'] ) = WP_Application_Passwords::create_new_application_password( 1, array( 'name' => 'ShipSEO tests' ) );
$seed['user']             = get_userdata( 1 )->user_login;
$seed['urls']             = array();
foreach ( array( 'home', 'services', 'product', 'shop', 'built' ) as $name ) {
	if ( isset( $seed[ $name ] ) ) {
		$seed['urls'][ $name ] = get_permalink( $seed[ $name ] );
	}
}
echo wp_json_encode( $seed );
