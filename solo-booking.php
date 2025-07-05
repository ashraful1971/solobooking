<?php

/**
 * Plugin Name: Solo Booking
 * Description: This is a booking plugin
 * Plugin URI: https://techimum.com
 * Author: Ashraful
 * Author URI: https://mohammadashraful.com
 * Version: 1.0.0
 * Text Domain: solo-booking
 */

if (!defined('ABSPATH')) {
    exit; // Exit if accessed directly.
}

// Autoloader
require_once 'vendor/autoload.php';

// Routes
require_once 'routes/api.php';

// Imports

use Techimium\SoloBooking\Application;
use Techimium\SoloBooking\Hooks\Actions\EnqueueScriptsAdmin;
use Techimium\SoloBooking\Hooks\Actions\RegisterAdminMenu;
use Techimium\SoloBooking\Hooks\Actions\RegisterLanguageDomain;
use Techimium\SoloBooking\Hooks\Actions\RegisterRestApi;
use Techimium\SoloBooking\Hooks\Actions\SMTPConfig;
use Techimium\SoloBooking\Migrations\CreateBookingsTable;
use Techimium\SoloBooking\Migrations\CreateBookingTypesTable;
use Techimium\SoloBooking\Migrations\CreateOptionsTable;
use Techimium\SoloBooking\Migrations\CreatePaymentsTable;
use Techimium\SoloBooking\Shortcodes\BookingForm;

// Constants
define('SOLO_BOOKING_VERSION', '1.0.0');
define('SOLO_BOOKING_DEV_MODE', true);
define('SOLO_BOOKING_PLUGIN_FILE', __FILE__);
define('SOLO_BOOKING_WORKING_DIRECTORY', dirname(SOLO_BOOKING_PLUGIN_FILE));
define('SOLO_BOOKING_PLUGIN_PATH', plugin_dir_path(__FILE__));
define('SOLO_BOOKING_PLUGIN_URL', plugins_url('', __FILE__));

// App Class
Application::getInstance()
    ->with_activation_actions([])
    ->with_deactivation_actions([])
    ->with_migrations([
        CreateBookingTypesTable::class,
        CreateBookingsTable::class,
        CreatePaymentsTable::class,
        CreateOptionsTable::class
    ])
    ->with_hooks([
        RegisterAdminMenu::class,
        RegisterRestApi::class,
        EnqueueScriptsAdmin::class,
        RegisterLanguageDomain::class,
        SMTPConfig::class
    ])
    ->with_shortcodes([
        BookingForm::class
    ])
    ->boot();
