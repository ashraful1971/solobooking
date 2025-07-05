<?php

namespace Techimium\SoloBooking\Hooks\Actions;

use Techimium\SoloBooking\Hooks\BaseHook;

/**
 * This hook is responsible for enqueueing the admin styles and script.
 *
 * @since 3.0.0
 */
class EnqueueScriptsAdmin extends BaseHook
{
    public function get_name()
    {
        return 'admin_enqueue_scripts';
    }

    public function get_type()
    {
        return static::ACTION;
    }

    public function get_priority()
    {
        return 1;
    }

    public function handle(...$args)
    {
        $this->register_scripts();
        $this->register_styles();
    }

    protected function register_scripts()
    {
        $asset = include(SOLO_BOOKING_PLUGIN_PATH . '/build/index.asset.php');
        wp_register_script(
            'solo-booking-bundle',
            SOLO_BOOKING_PLUGIN_URL . '/build/index.js',
            $asset['dependencies'],
            $asset['version'],
            array(
                'in_footer' => true,
            )
        );
        wp_enqueue_script('solo-booking-bundle');

        wp_localize_script('solo-booking-bundle', 'soloBooking', array(
            'rest_url' => rest_url(),
            'nonce' => wp_create_nonce('wp_rest'),
            'site_url' => get_site_url(),
        ));
    }

    protected function register_styles()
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
}
