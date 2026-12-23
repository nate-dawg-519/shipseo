<?php
/**
 * Business details the owner types in, turned into the structured data Google reads.
 *
 * @package ShipSEO
 */

defined( 'ABSPATH' ) || exit;

/** Business details. */
class ShipSEO_Business {

	const DAYS = array( 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday' );

	/**
	 * Kinds of business offered in the form: schema.org type => name for people.
	 *
	 * @return string[]
	 */
	public static function types() {
		return array(
			'LocalBusiness'     => __( 'Local business (anything not listed)', 'shipseo' ),
			'Organization'      => __( 'Online only, club, charity or blog', 'shipseo' ),
			'AccountingService' => __( 'Accountant or bookkeeper', 'shipseo' ),
			'Bakery'            => __( 'Bakery', 'shipseo' ),
			'BeautySalon'       => __( 'Beauty salon', 'shipseo' ),
			'GeneralContractor' => __( 'Builder', 'shipseo' ),
			'CafeOrCoffeeShop'  => __( 'Café or coffee shop', 'shipseo' ),
			'Dentist'           => __( 'Dentist', 'shipseo' ),
			'Electrician'       => __( 'Electrician', 'shipseo' ),
			'RealEstateAgent'   => __( 'Estate agent', 'shipseo' ),
			'Florist'           => __( 'Florist', 'shipseo' ),
			'AutoRepair'        => __( 'Garage or car repairs', 'shipseo' ),
			'ExerciseGym'       => __( 'Gym', 'shipseo' ),
			'HairSalon'         => __( 'Hairdresser or barber', 'shipseo' ),
			'BedAndBreakfast'   => __( 'Bed and breakfast', 'shipseo' ),
			'Hotel'             => __( 'Hotel', 'shipseo' ),
			'Locksmith'         => __( 'Locksmith', 'shipseo' ),
			'NailSalon'         => __( 'Nail salon', 'shipseo' ),
			'HousePainter'      => __( 'Painter and decorator', 'shipseo' ),
			'Plumber'           => __( 'Plumber or heating engineer', 'shipseo' ),
			'BarOrPub'          => __( 'Pub or bar', 'shipseo' ),
			'MovingCompany'     => __( 'Removals', 'shipseo' ),
			'Restaurant'        => __( 'Restaurant', 'shipseo' ),
			'RoofingContractor' => __( 'Roofer', 'shipseo' ),
			'Store'             => __( 'Shop', 'shipseo' ),
			'LegalService'      => __( 'Solicitor', 'shipseo' ),
			'VeterinaryCare'    => __( 'Vet', 'shipseo' ),
		);
	}

	/**
	 * Clean what the form sent. Returns an error the owner can act on when something is wrong.
	 *
	 * @param mixed $in Form values.
	 * @return array|WP_Error
	 */
	public static function clean( $in ) {
		$in  = is_array( $in ) ? $in : array();
		$out = array();
		foreach ( array( 'name', 'phone', 'street', 'town', 'postcode', 'country' ) as $key ) {
			$out[ $key ] = isset( $in[ $key ] ) && is_string( $in[ $key ] ) ? mb_substr( sanitize_text_field( $in[ $key ] ), 0, 200 ) : '';
		}
		if ( '' === $out['name'] ) {
			return new WP_Error( 'shipseo_name', __( 'Please add your business name.', 'shipseo' ), array( 'status' => 400 ) );
		}
		$out['country'] = strtoupper( $out['country'] );
		if ( '' !== $out['country'] && ! preg_match( '/^[A-Z]{2}$/', $out['country'] ) ) {
			return new WP_Error( 'shipseo_country', __( 'Please use a two letter country code, such as GB.', 'shipseo' ), array( 'status' => 400 ) );
		}
		$out['type']  = isset( $in['type'] ) && is_string( $in['type'] ) && isset( self::types()[ $in['type'] ] ) ? $in['type'] : 'LocalBusiness';
		$out['hours'] = array();
		foreach ( self::DAYS as $day ) {
			$open  = isset( $in['hours'][ $day ]['open'] ) ? $in['hours'][ $day ]['open'] : '';
			$close = isset( $in['hours'][ $day ]['close'] ) ? $in['hours'][ $day ]['close'] : '';
			if ( '' === $open && '' === $close ) {
				continue;
			}
			if ( ! self::is_time( $open ) || ! self::is_time( $close ) ) {
				/* translators: %s: day of the week. */
				return new WP_Error( 'shipseo_hours', sprintf( __( 'Please give both an opening and a closing time for %s, or leave both empty.', 'shipseo' ), self::day_name( $day ) ), array( 'status' => 400 ) );
			}
			$out['hours'][ $day ] = array(
				'open'  => $open,
				'close' => $close,
			);
		}
		return $out;
	}

	/**
	 * Day name in the site's language.
	 *
	 * @param string $day English day name.
	 * @return string
	 */
	public static function day_name( $day ) {
		global $wp_locale;
		return $wp_locale->get_weekday( ( array_search( $day, self::DAYS, true ) + 1 ) % 7 );
	}

	/**
	 * A 24 hour time such as 09:00.
	 *
	 * @param mixed $value Time.
	 * @return bool
	 */
	private static function is_time( $value ) {
		return is_string( $value ) && 1 === preg_match( '/^([01]\d|2[0-3]):[0-5]\d$/', $value );
	}

	/**
	 * The structured data. Only what the owner typed; nothing is guessed.
	 *
	 * @param array $b Clean details.
	 * @return array
	 */
	public static function schema( $b ) {
		$data = array(
			'@context' => 'https://schema.org',
			'@type'    => $b['type'],
			'@id'      => home_url( '/#business' ),
			'name'     => $b['name'],
			'url'      => home_url( '/' ),
		);
		if ( $b['phone'] ) {
			$data['telephone'] = $b['phone'];
		}
		$logo = wp_get_attachment_image_url( (int) get_theme_mod( 'custom_logo' ), 'full' );
		if ( $logo ) {
			$data['logo']  = $logo;
			$data['image'] = $logo;
		}
		$address = array_filter(
			array(
				'streetAddress'   => $b['street'],
				'addressLocality' => $b['town'],
				'postalCode'      => $b['postcode'],
			)
		);
		if ( $address ) {
			$data['address'] = array( '@type' => 'PostalAddress' ) + $address + array_filter( array( 'addressCountry' => $b['country'] ) );
		}
		if ( $b['hours'] && 'Organization' !== $b['type'] ) {
			$data['openingHoursSpecification'] = array();
			foreach ( $b['hours'] as $day => $time ) {
				$data['openingHoursSpecification'][] = array(
					'@type'     => 'OpeningHoursSpecification',
					'dayOfWeek' => $day,
					'opens'     => $time['open'],
					'closes'    => $time['close'],
				);
			}
		}
		return $data;
	}

	/**
	 * What to put in the form to start with: saved details, or what the pages already show.
	 *
	 * @param array[] $pages Page facts from the last check.
	 * @return array
	 */
	public static function draft( $pages ) {
		$saved = get_option( 'shipseo_business' );
		if ( is_array( $saved ) ) {
			return $saved;
		}
		$phone    = '';
		$postcode = '';
		foreach ( $pages as $p ) {
			$phone    = $phone || empty( $p['phones'] ) ? $phone : $p['phones'][0];
			$postcode = $postcode || empty( $p['postcodes'] ) ? $postcode : $p['postcodes'][0];
		}
		return array(
			'name'     => wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES ),
			'type'     => 'LocalBusiness',
			'phone'    => $phone,
			'street'   => '',
			'town'     => '',
			'postcode' => $postcode,
			'country'  => 'en_GB' === get_locale() || $postcode ? 'GB' : '',
			'hours'    => array(),
		);
	}
}
