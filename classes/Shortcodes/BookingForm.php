<?php

namespace Techimium\SoloBooking\Shortcodes;

use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Shortcodes\Shortcode;

class BookingForm extends Shortcode
{
    protected $name = 'solo-booking';

    public function callback($attributes, string $content = '', string $shortcode_tag = '')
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
