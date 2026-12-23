<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Services\Settings\LayoutPreferences;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Fonts;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

/**
 * Enqueue the admin app bundle — only on the plugin's own screens (no reason to
 * pay for it, or its fonts, anywhere else in wp-admin).
 */
class EnqueueScriptsAdmin extends Hook {

	public function get_name() {
		return 'admin_enqueue_scripts';
	}

	public function get_type() {
		return static::ACTION;
	}

	public function get_priority() {
		return 1;
	}

	public function handle( ...$args ) {
		$hook_suffix = (string) ( $args[0] ?? '' );

		if ( strpos( $hook_suffix, 'solo-booking' ) === false ) {
			return;
		}

		$this->register_scripts();
		$this->register_styles();
	}

	protected function register_scripts() {
		$asset = include SOLO_BOOKING_PLUGIN_PATH . 'build/index.asset.php';
		wp_register_script(
			'solo-booking-bundle',
			SOLO_BOOKING_PLUGIN_URL . '/build/index.js',
			$asset['dependencies'],
			$asset['version'],
			array(
				'in_footer' => true,
			)
		);
		wp_enqueue_script( 'solo-booking-bundle' );
		wp_set_script_translations( 'solo-booking-bundle', 'solo-booking', SOLO_BOOKING_PLUGIN_PATH . 'languages' );

		wp_localize_script(
			'solo-booking-bundle',
			'soloBooking',
			array(
				'rest_url'      => rest_url(),
				'nonce'         => wp_create_nonce( 'wp_rest' ),
				'site_url'      => get_site_url(),
				'currency'      => BusinessProfile::currency(),
				'start_of_week' => (int) get_option( 'start_of_week', 0 ),
				'business_tz'   => app( TimezoneService::class )->getBusinessTimezone()->getName(),
				'preferences'   => app( LayoutPreferences::class )->forUser( get_current_user_id() ),
			)
		);
	}

	protected function register_styles() {
		$asset = include SOLO_BOOKING_PLUGIN_PATH . 'build/index.asset.php';
		wp_register_style(
			'solo-booking-style',
			SOLO_BOOKING_PLUGIN_URL . '/build/index.css',
			array(),
			$asset['version'],
			'all'
		);
		wp_style_add_data( 'solo-booking-style', 'rtl', 'replace' );
		wp_enqueue_style( 'solo-booking-style' );
		Fonts::enqueue();
	}
}
