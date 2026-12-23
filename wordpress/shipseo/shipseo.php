<?php
/**
 * Plugin Name:       ShipSEO
 * Plugin URI:        https://nate-dawg-519.github.io/shipseo/
 * Description:       Finds what stops customers finding your site in Google and AI search, explains it in plain English, and fixes the common problems for you. Free, private, no account.
 * Version:           0.1.0
 * Requires at least: 6.3
 * Requires PHP:      7.4
 * Author:            Nath
 * Author URI:        https://github.com/nate-dawg-519
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       shipseo
 *
 * @package ShipSEO
 */

defined( 'ABSPATH' ) || exit;

define( 'SHIPSEO_VERSION', '0.1.0' );
define( 'SHIPSEO_FILE', __FILE__ );
define( 'SHIPSEO_DIR', plugin_dir_path( __FILE__ ) );

require_once SHIPSEO_DIR . 'includes/class-shipseo-reader.php';
require_once SHIPSEO_DIR . 'includes/class-shipseo-robots.php';
require_once SHIPSEO_DIR . 'includes/class-shipseo-checks.php';
require_once SHIPSEO_DIR . 'includes/class-shipseo-guides.php';
require_once SHIPSEO_DIR . 'includes/class-shipseo-seo-fields.php';
require_once SHIPSEO_DIR . 'includes/class-shipseo-business.php';
require_once SHIPSEO_DIR . 'includes/class-shipseo-output.php';
require_once SHIPSEO_DIR . 'includes/class-shipseo-scanner.php';
require_once SHIPSEO_DIR . 'includes/class-shipseo-report.php';
require_once SHIPSEO_DIR . 'includes/class-shipseo-fixes.php';
require_once SHIPSEO_DIR . 'includes/class-shipseo-rest.php';
require_once SHIPSEO_DIR . 'includes/class-shipseo-admin.php';

ShipSEO_Output::init();
ShipSEO_Rest::init();
ShipSEO_Admin::init();
