<?php

/**
 * Plugin Name: Solo Booking
 * Description: A friendly booking plugin for solo business owners — services, availability, deposits, and Stripe or cash payments.
 * Plugin URI: https://techimum.com
 * Author: Ashraful
 * Author URI: https://mohammadashraful.com
 * Version: 1.0.0
 * Requires at least: 6.2
 * Requires PHP: 7.4
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: solo-booking
 * Domain Path: /languages
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

// Paths must be __DIR__-anchored: bare relative requires resolve against the
// CWD first, and e.g. wp-cli run from a directory containing another
// composer vendor/ would load a foreign autoloader and fatal the site.
if ( ! file_exists( __DIR__ . '/vendor/autoload.php' ) ) {
	add_action(
		'admin_notices',
		function () {
			echo '<div class="notice notice-error"><p>';
			esc_html_e( 'Solo Booking is missing its vendor directory. Run "composer install" or use a release build.', 'solo-booking' );
			echo '</p></div>';
		}
	);

	return;
}

// Autoloader
require_once __DIR__ . '/vendor/autoload.php';

// Namespaced helper functions
require_once __DIR__ . '/core/helpers.php';

// Constants
define( 'SOLO_BOOKING_VERSION', '1.0.0' );
define( 'SOLO_BOOKING_PLUGIN_FILE', __FILE__ );
define( 'SOLO_BOOKING_WORKING_DIRECTORY', dirname( SOLO_BOOKING_PLUGIN_FILE ) );
define( 'SOLO_BOOKING_PLUGIN_PATH', plugin_dir_path( __FILE__ ) );
define( 'SOLO_BOOKING_PLUGIN_URL', plugins_url( '', __FILE__ ) );

// Application
( require __DIR__ . '/bootstrap/app.php' )->boot();
