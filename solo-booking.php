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

// Routes
require_once __DIR__ . '/routes/api.php';

// Imports

use Techimium\SoloBooking\App\Hooks\Actions\EnqueueScriptsAdmin;
use Techimium\SoloBooking\App\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\App\Hooks\Actions\RegisterAdminMenu;
use Techimium\SoloBooking\App\Hooks\Actions\RegisterBlocks;
use Techimium\SoloBooking\App\Hooks\Actions\RegisterPrivacyHooks;
use Techimium\SoloBooking\App\Hooks\Actions\RegisterRestApi;
use Techimium\SoloBooking\App\Hooks\Actions\SendBookingNotification;
use Techimium\SoloBooking\App\Hooks\Actions\SendBookingReminders;
use Techimium\SoloBooking\App\Hooks\Actions\SendCancellationNotification;
use Techimium\SoloBooking\App\Hooks\Actions\SendPaymentConfirmation;
use Techimium\SoloBooking\App\Hooks\Actions\SendPaymentConflictNotification;
use Techimium\SoloBooking\App\Hooks\Actions\SendRescheduleNotification;
use Techimium\SoloBooking\App\Hooks\Activation\ScheduleCronJobs;
use Techimium\SoloBooking\App\Hooks\Activation\SeedDefaultOptions;
use Techimium\SoloBooking\App\Hooks\Deactivation\FlushRewriteRules;
use Techimium\SoloBooking\App\Hooks\Deactivation\UnscheduleCronJobs;
use Techimium\SoloBooking\App\Hooks\Filters\AddAdminBodyClass;
use Techimium\SoloBooking\App\Shortcodes\BookingForm;
use Techimium\SoloBooking\Core\Foundation\Application;
use Techimium\SoloBooking\Core\View\View;
use Techimium\SoloBooking\Database\Migrations\CreateBookingsTable;
use Techimium\SoloBooking\Database\Migrations\CreateBookingTypesTable;
use Techimium\SoloBooking\Database\Migrations\CreateOptionsTable;
use Techimium\SoloBooking\Database\Migrations\CreatePaymentsTable;
use Techimium\SoloBooking\Database\Migrations\CreateScheduleExceptionsTable;

// Constants
define( 'SOLO_BOOKING_VERSION', '1.0.0' );
define( 'SOLO_BOOKING_PLUGIN_FILE', __FILE__ );
define( 'SOLO_BOOKING_WORKING_DIRECTORY', dirname( SOLO_BOOKING_PLUGIN_FILE ) );
define( 'SOLO_BOOKING_PLUGIN_PATH', plugin_dir_path( __FILE__ ) );
define( 'SOLO_BOOKING_PLUGIN_URL', plugins_url( '', __FILE__ ) );

View::set_plugin_path( __DIR__ . '/resources/views' );
View::set_theme_path( get_stylesheet_directory() . '/solo-booking' );


// App Class
Application::getInstance()
	->with_activation_actions(
		array(
			SeedDefaultOptions::class,
			ScheduleCronJobs::class,
		)
	)
	->with_deactivation_actions(
		array(
			FlushRewriteRules::class,
			UnscheduleCronJobs::class,
		)
	)
	->with_migrations(
		array(
			// Bookings come last: their foreign keys point at booking types and payments.
			CreateBookingTypesTable::class,
			CreatePaymentsTable::class,
			CreateOptionsTable::class,
			CreateScheduleExceptionsTable::class,
			CreateBookingsTable::class,
		)
	)
	->with_hooks(
		array(
			RegisterAdminMenu::class,
			RegisterRestApi::class,
			EnqueueScriptsAdmin::class,
			AddAdminBodyClass::class,
			ExpirePendingBookings::class,
			SendBookingNotification::class,
			SendCancellationNotification::class,
			SendRescheduleNotification::class,
			SendBookingReminders::class,
			SendPaymentConfirmation::class,
			SendPaymentConflictNotification::class,
			RegisterPrivacyHooks::class,
			RegisterBlocks::class,
		)
	)
	->with_shortcodes(
		array(
			BookingForm::class,
		)
	)
	->boot();
