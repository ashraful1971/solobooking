<?php

namespace Techimium\SoloBooking;

use Techimium\SoloBooking\Models\Option;
use Techimium\SoloBooking\Services\Log;
use Techimium\SoloBooking\Services\MigrationManager;
use Techimium\SoloBooking\Services\Route;

class SoloBooking
{
    private static $instance;

    public function __construct()
    {
        date_default_timezone_set(get_option('timezone_string'));

        set_exception_handler([$this, 'exceptionHandler']);

        $this->initHooks();
    }

    public static function init()
    {
        if (!self::$instance) {
            self::$instance = new self();
        }

        return self::$instance;
    }

    public function initHooks()
    {
        // activation, deactivation and uninstallation hook
        register_activation_hook(SOLO_BOOKING_PLUGIN_FILE, [$this, 'activationAction']);
        register_deactivation_hook(SOLO_BOOKING_PLUGIN_FILE, [$this, 'deactivationAction']);
        register_uninstall_hook(SOLO_BOOKING_PLUGIN_FILE, [SoloBooking::class, 'uninstallationAction']);

        // admin styles and scripts
        add_action('admin_enqueue_scripts', [$this, 'addAdminStyles']);
        add_action('admin_enqueue_scripts', [$this, 'addAdminScripts']);

        // plugin page
        add_action('admin_menu', [$this, 'addPluginPage']);

        // register api routes
        add_action('rest_api_init', [$this, 'registerRoutes']);

        // register api routes
        add_shortcode('solo-booking', [$this, 'soloBookingShortcode']);
    }

    public function exceptionHandler($exception)
    {
        Log::error('Uncaught exception: ' . $exception->getMessage() . ' in ' . $exception->getFile() . ' on line ' . $exception->getLine());

        if (defined('REST_REQUEST') && REST_REQUEST) {
            wp_send_json([
                'error' => 'An unexpected error occurred.',
                'code' => 'internal_server_error',
            ], 500);
            exit;
        } else {
            echo 'An unexpected error occurred. Please try again later.';
            exit;
        }
    }

    public function activationAction()
    {
        MigrationManager::up();
    }

    public function deactivationAction()
    {
        // MigrationManager::down();
    }

    public static function uninstallationAction()
    {
        MigrationManager::down();
    }

    public function registerRoutes()
    {
        Route::register();
    }

    public function addPluginPage()
    {
        add_menu_page(
            'Solo Booking',
            'Solo Booking',
            'manage_options',
            'solo-booking',
            [$this, 'renderPluginPage']
        );
    }

    public function renderPluginPage()
    {
        echo '<div id="solo-booking"></div>';
    }

    public function addAdminStyles()
    {
        wp_register_style(
            'solo-booking-style',
            SOLO_BOOKING_PLUGIN_URL . '/build/index.css',
            [],
            '1.0',
            'all'
        );
        wp_enqueue_style('solo-booking-style');
    }

    public function addAdminScripts()
    {
        $asset = include(SOLO_BOOKING_PLUGIN_PATH . '/build/index.asset.php');
        wp_register_script(
            'solo-booking-script',
            SOLO_BOOKING_PLUGIN_URL . '/build/index.js',
            $asset['dependencies'],
            $asset['version'],
            array(
                'in_footer' => true,
            )
        );
        wp_enqueue_script('solo-booking-script');

        wp_localize_script('solo-booking-script', 'soloBooking', array(
            'rest_url' => rest_url(),
            'nonce' => wp_create_nonce('wp_rest'),
        ));
    }

    public function soloBookingShortcode()
    {
        wp_register_style(
            'solo-booking-frontend-style',
            SOLO_BOOKING_PLUGIN_URL . './build/frontend.css',
            [],
            '1.0',
            'all'
        );
        wp_enqueue_style('solo-booking-frontend-style');

        $asset = include(SOLO_BOOKING_PLUGIN_PATH . './build/frontend.asset.php');
        wp_register_script(
            'solo-booking-frontend-script',
            SOLO_BOOKING_PLUGIN_URL . './build/frontend.js',
            $asset['dependencies'],
            $asset['version'],
            array(
                'in_footer' => true,
            )
        );
        wp_enqueue_script('solo-booking-frontend-script');

        wp_localize_script('solo-booking-frontend-script', 'soloBooking', array(
            'rest_url' => rest_url(),
            'stripe_key' => Option::get('stripe_publishable_key'),
            'redirect_url' => Option::get('redirect_url'),
        ));

        return '<div id="solo-booking"></div>';
    }
}
