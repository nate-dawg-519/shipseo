<?php
/**
 * Reads robots.txt the way Google does: the most specific group for a crawler, then the longest matching rule.
 *
 * @package ShipSEO
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** The parts of robots.txt that ShipSEO needs. */
class ShipSEO_Robots {

	/** Crawlers that fetch pages so an AI assistant can quote and link to them. Not the ones that collect training data. */
	const AI_SEARCH = array(
		'OAI-SearchBot'    => 'ChatGPT',
		'ChatGPT-User'     => 'ChatGPT',
		'Claude-SearchBot' => 'Claude',
		'Claude-User'      => 'Claude',
		'PerplexityBot'    => 'Perplexity',
		'bingbot'          => 'Bing and Copilot',
	);

	/**
	 * May this crawler fetch this path?
	 *
	 * @param string $raw  Contents of robots.txt.
	 * @param string $path Path, starting with /.
	 * @param string $bot  Crawler name.
	 * @return bool
	 */
	public static function allowed( $raw, $path, $bot ) {
		$rules = self::rules_for( $raw, strtolower( $bot ) );
		$best  = null;
		foreach ( $rules as $rule ) {
			list( $allow, $pattern ) = $rule;
			if ( '' === $pattern || ! preg_match( self::regex( $pattern ), $path ) ) {
				continue;
			}
			$length = strlen( $pattern );
			if ( null === $best || $length > $best[1] || ( $length === $best[1] && $allow ) ) {
				$best = array( $allow, $length );
			}
		}
		return null === $best ? true : $best[0];
	}

	/**
	 * AI assistants shut out of the whole site.
	 *
	 * @param string $raw Contents of robots.txt.
	 * @return string[] Assistant names.
	 */
	public static function blocked_ai( $raw ) {
		$out = array();
		foreach ( self::AI_SEARCH as $bot => $name ) {
			if ( ! self::allowed( $raw, '/', $bot ) && ! self::allowed( $raw, '/shipseo-probe-page', $bot ) ) {
				$out[ $name ] = true;
			}
		}
		return array_keys( $out );
	}

	/**
	 * Sitemap addresses named in the file.
	 *
	 * @param string $raw Contents of robots.txt.
	 * @return string[]
	 */
	public static function sitemaps( $raw ) {
		preg_match_all( '/^\s*sitemap\s*:\s*(\S+)/im', $raw, $m );
		return $m[1];
	}

	/**
	 * The rules that apply to a crawler: its own groups, or the * groups when it has none.
	 *
	 * @param string $raw Contents of robots.txt.
	 * @param string $bot Lower case crawler name.
	 * @return array[] Pairs of allow flag and pattern.
	 */
	private static function rules_for( $raw, $bot ) {
		$own     = array();
		$star    = array();
		$has_own = false;
		$agents  = array();
		$in_ua   = false;
		foreach ( preg_split( '/\r\n|\r|\n/', $raw ) as $line ) {
			$line = trim( preg_replace( '/#.*$/', '', $line ) );
			if ( false === strpos( $line, ':' ) ) {
				continue;
			}
			list( $key, $value ) = array_map( 'trim', explode( ':', $line, 2 ) );
			$key                 = strtolower( $key );
			if ( 'user-agent' === $key ) {
				if ( ! $in_ua ) {
					$agents = array();
				}
				$agents[] = strtolower( $value );
				$in_ua    = true;
				$has_own  = $has_own || strtolower( $value ) === $bot;
				continue;
			}
			if ( 'allow' !== $key && 'disallow' !== $key ) {
				continue;
			}
			$in_ua = false;
			$rule  = array( 'allow' === $key, $value );
			if ( in_array( $bot, $agents, true ) ) {
				$own[] = $rule;
			}
			if ( in_array( '*', $agents, true ) ) {
				$star[] = $rule;
			}
		}
		return $has_own ? $own : $star;
	}

	/**
	 * Turn a robots.txt pattern into a regular expression.
	 *
	 * @param string $pattern Pattern with * and $.
	 * @return string
	 */
	private static function regex( $pattern ) {
		$end     = '$' === substr( $pattern, -1 );
		$pattern = $end ? substr( $pattern, 0, -1 ) : $pattern;
		$pattern = preg_replace( '/\*+/', '*', $pattern );
		return '#^' . str_replace( '\*', '.*', preg_quote( $pattern, '#' ) ) . ( $end ? '$' : '' ) . '#s';
	}
}
