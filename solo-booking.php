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

// Autoloader
require_once 'vendor/autoload.php';

// Global helpers (app(), etc.)
require_once 'classes/Core/helpers.php';

// Routes
require_once 'routes/api.php';

// Imports

use Techimium\SoloBooking\Core\Application;
use Techimium\SoloBooking\Core\View;
use Techimium\SoloBooking\Hooks\Actions\EnqueueScriptsAdmin;
use Techimium\SoloBooking\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\Hooks\Actions\RegisterAdminMenu;
use Techimium\SoloBooking\Hooks\Actions\SendBookingNotification;
use Techimium\SoloBooking\Hooks\Actions\SendPaymentConfirmation;
use Techimium\SoloBooking\Hooks\Actions\RegisterLanguageDomain;
use Techimium\SoloBooking\Hooks\Actions\RegisterRestApi;
use Techimium\SoloBooking\Hooks\Actions\SMTPConfig;
use Techimium\SoloBooking\Hooks\ActivationActions\ScheduleCronJobs;
use Techimium\SoloBooking\Hooks\ActivationActions\SeedDefaultOptions;
use Techimium\SoloBooking\Hooks\DeactivationAction\FlushRewriteRules;
use Techimium\SoloBooking\Hooks\DeactivationAction\UnscheduleCronJobs;
use Techimium\SoloBooking\Hooks\Filters\MailFromAddress;
use Techimium\SoloBooking\Hooks\Filters\MailFromName;
use Techimium\SoloBooking\Migrations\CreateBookingsTable;
use Techimium\SoloBooking\Migrations\CreateBookingTypesTable;
use Techimium\SoloBooking\Migrations\CreateOptionsTable;
use Techimium\SoloBooking\Migrations\CreatePaymentsTable;
use Techimium\SoloBooking\Migrations\CreateScheduleExceptionsTable;
use Techimium\SoloBooking\Migrations\HardenSchema;
use Techimium\SoloBooking\Migrations\ConvertMoneyToCents;
use Techimium\SoloBooking\Hooks\UninstallActions\CleanupTransients;
use Techimium\SoloBooking\Shortcodes\BookingForm;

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
	->with_uninstall_actions(
		array(
			CleanupTransients::class,
		)
	)
	->with_migrations(
		array(
			CreateBookingTypesTable::class,
			CreateBookingsTable::class,
			CreatePaymentsTable::class,
			CreateOptionsTable::class,
			CreateScheduleExceptionsTable::class,
			HardenSchema::class,
			ConvertMoneyToCents::class,
		)
	)
	->with_hooks(
		array(
			RegisterAdminMenu::class,
			RegisterRestApi::class,
			EnqueueScriptsAdmin::class,
			RegisterLanguageDomain::class,
			SMTPConfig::class,
			MailFromAddress::class,
			MailFromName::class,
			ExpirePendingBookings::class,
			SendBookingNotification::class,
			SendPaymentConfirmation::class,
		)
	)
	->with_shortcodes(
		array(
			BookingForm::class,
		)
	)
	->boot();
