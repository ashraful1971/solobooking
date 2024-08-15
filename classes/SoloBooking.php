<?php

namespace Techimium\SoloBooking;

class SoloBooking
{
    private static $instance;

    public function __construct()
    {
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
        // admin styles and scripts
        add_action('admin_enqueue_scripts', [$this, 'addAdminStyles']);
        add_action('admin_enqueue_scripts', [$this, 'addAdminScripts']);

        // plugin page
        add_action('admin_menu', [$this, 'addPluginPage']);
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
