<?php

namespace Techimium\SoloBooking;

use Techimium\SoloBooking\Models\BookingType;
use Techimium\SoloBooking\Services\MigrationManager;

class SoloBooking
{
    private static $instance;
    private $controllers;

    public function __construct()
    {
        date_default_timezone_set( get_option( 'timezone_string' ) );
        $this->initHooks();
    }

    public static function init($controllers)
    {
        if (!self::$instance) {
            self::$instance = new self();
            self::$instance->controllers = $controllers;
        }

        return self::$instance;
    }

    public function initHooks()
    {
        // activation, deactivation and uninstallation hook
        register_activation_hook( SOLO_BOOKING_PLUGIN_FILE, [$this, 'activationAction'] );
        register_deactivation_hook( SOLO_BOOKING_PLUGIN_FILE, [$this, 'deactivationAction'] );
        register_deactivation_hook( SOLO_BOOKING_PLUGIN_FILE, [$this, 'uninstallationAction'] );

        // admin styles and scripts
        add_action('admin_enqueue_scripts', [$this, 'addAdminStyles']);
        add_action('admin_enqueue_scripts', [$this, 'addAdminScripts']);

        // plugin page
        add_action('admin_menu', [$this, 'addPluginPage']);
        
        // register api routes
        add_action( 'rest_api_init', [$this, 'registerRoutes']);
    }

    public function activationAction()
    {
        MigrationManager::up();
    }
    
    public function deactivationAction()
    {
        // MigrationManager::down();
    }
    
    public function uninstallationAction()
    {
        MigrationManager::down();
    }

    public function registerRoutes()
    {
        foreach($this->controllers as $controller){
            $obj = new $controller();
            $obj->register_routes();
        }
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
            SOLO_BOOKING_PLUGIN_URL . '/assets/css/style.css',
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
    }
}
