<?php

/**
 * Plugin Name: Solo Booking
 * Description: A friendly booking plugin for solo business owners — services, availability, deposits, and Stripe or cash payments.
 * Plugin URI: https://techimum.com
 * Author: Ashraful
 * Author URI: https://mohammadashraful.com
 * Version: 1.1.0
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
require_once __DIR__ . '/classes/Core/helpers.php';

// Routes
require_once __DIR__ . '/routes/api.php';

// Imports

use Techimium\SoloBooking\Core\Application;
use Techimium\SoloBooking\Core\View;
use Techimium\SoloBooking\Hooks\Actions\EnqueueScriptsAdmin;
use Techimium\SoloBooking\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\Hooks\Actions\RegisterAdminMenu;
use Techimium\SoloBooking\Hooks\Actions\RegisterBlocks;
use Techimium\SoloBooking\Hooks\Actions\SendBookingNotification;
use Techimium\SoloBooking\Hooks\Actions\SendBookingReminders;
use Techimium\SoloBooking\Hooks\Actions\SendCancellationNotification;
use Techimium\SoloBooking\Hooks\Actions\SendRescheduleNotification;
use Techimium\SoloBooking\Hooks\Actions\SendPaymentConfirmation;
use Techimium\SoloBooking\Hooks\Actions\SendPaymentConflictNotification;
use Techimium\SoloBooking\Hooks\Actions\RegisterPrivacyHooks;
use Techimium\SoloBooking\Hooks\Actions\RegisterRestApi;
use Techimium\SoloBooking\Hooks\Filters\AddAdminBodyClass;
use Techimium\SoloBooking\Hooks\ActivationActions\ScheduleCronJobs;
use Techimium\SoloBooking\Hooks\ActivationActions\SeedDefaultOptions;
use Techimium\SoloBooking\Hooks\DeactivationAction\FlushRewriteRules;
use Techimium\SoloBooking\Hooks\DeactivationAction\UnscheduleCronJobs;
use Techimium\SoloBooking\Migrations\AddBookingSelfServiceColumns;
use Techimium\SoloBooking\Migrations\AddPaymentReceiptColumns;
use Techimium\SoloBooking\Migrations\AddServiceTileColor;
use Techimium\SoloBooking\Migrations\CreateBookingsTable;
use Techimium\SoloBooking\Migrations\CreateBookingTypesTable;
use Techimium\SoloBooking\Migrations\CreateOptionsTable;
use Techimium\SoloBooking\Migrations\CreatePaymentsTable;
use Techimium\SoloBooking\Migrations\CreateScheduleExceptionsTable;
use Techimium\SoloBooking\Migrations\HardenSchema;
use Techimium\SoloBooking\Migrations\ConvertMoneyToCents;
use Techimium\SoloBooking\Shortcodes\BookingForm;

// Constants
define( 'SOLO_BOOKING_VERSION', '1.1.0' );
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
			// ConvertMoneyToCents MUST run before the Create* migrations: legacy
			// installs still have decimal dollar columns, and dbDelta would coerce
			// them straight to the bigint declared below — rounding away the cents
			// before the ×100 conversion. It no-ops when tables are missing (fresh
			// install) or already bigint, so this order is safe everywhere.
			ConvertMoneyToCents::class,
			CreateBookingTypesTable::class,
			CreateBookingsTable::class,
			CreatePaymentsTable::class,
			CreateOptionsTable::class,
			CreateScheduleExceptionsTable::class,
			HardenSchema::class,
			AddBookingSelfServiceColumns::class,
			AddServiceTileColor::class,
			AddPaymentReceiptColumns::class,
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
