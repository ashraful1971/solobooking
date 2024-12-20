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

// Imports
use Techimium\SoloBooking\Controllers\PaymentController;
use Techimium\SoloBooking\Controllers\BookingController;
use Techimium\SoloBooking\Controllers\BookingTypeController;
use Techimium\SoloBooking\Controllers\OptionController;
use Techimium\SoloBooking\Services\MigrationManager;
use Techimium\SoloBooking\SoloBooking;

// Constants
define('SOLO_BOOKING_PLUGIN_FILE', __FILE__);
define('SOLO_BOOKING_PLUGIN_PATH', plugin_dir_path(__FILE__));
define('SOLO_BOOKING_PLUGIN_URL', plugins_url('', __FILE__));

// Plugin Class
SoloBooking::init([
    BookingTypeController::class,
    BookingController::class,
    PaymentController::class,
    OptionController::class
]);

