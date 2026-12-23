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
 *
 * @since 1.0.0
 */
class EnqueueScriptsAdmin extends Hook {

	/**
	 * Get the WordPress hook to listen to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getName(): string {
		return 'admin_enqueue_scripts';
	}

	/**
	 * Get the hook type.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getType(): string {
		return self::ACTION;
	}

	/**
	 * Get the priority; lower numbers run earlier.
	 *
	 * @since 1.0.0
	 *
	 * @return int
	 */
	public function getPriority(): int {
		return 1;
	}

	/**
	 * Load the admin app on the plugin's own pages.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed ...$args Arguments the hook passes.
	 * @return void
	 */
	public function handle( ...$args ): void {
		$hookSuffix = (string) ( $args[0] ?? '' );

		if ( strpos( $hookSuffix, 'solo-booking' ) === false ) {
			return;
		}

		$this->registerScripts();
		$this->registerStyles();
	}

	/**
	 * Load the script with the data it starts from.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	protected function registerScripts(): void {
		$asset = include SOLO_BOOKING_PLUGIN_PATH . 'build/index.asset.php';
		wp_register_script(
			'solo-booking-bundle',
			SOLO_BOOKING_PLUGIN_URL . '/build/index.js',
			$asset['dependencies'],
			$asset['version'],
			[
				'in_footer' => true,
			]
		);
		wp_enqueue_script( 'solo-booking-bundle' );
		wp_set_script_translations( 'solo-booking-bundle', 'solo-booking', SOLO_BOOKING_PLUGIN_PATH . 'languages' );

		wp_localize_script(
			'solo-booking-bundle',
			'soloBooking',
			[
				'rest_url'      => rest_url(),
				'nonce'         => wp_create_nonce( 'wp_rest' ),
				'site_url'      => get_site_url(),
				'currency'      => BusinessProfile::currency(),
				'start_of_week' => (int) get_option( 'start_of_week', 0 ),
				'business_tz'   => app( TimezoneService::class )->getBusinessTimezone()->getName(),
				'preferences'   => app( LayoutPreferences::class )->forUser( get_current_user_id() ),
			]
		);
	}

	/**
	 * Load the styles and fonts.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	protected function registerStyles(): void {
		$asset = include SOLO_BOOKING_PLUGIN_PATH . 'build/index.asset.php';
		wp_register_style(
			'solo-booking-style',
			SOLO_BOOKING_PLUGIN_URL . '/build/index.css',
			[],
			$asset['version'],
			'all'
		);
		wp_style_add_data( 'solo-booking-style', 'rtl', 'replace' );
		wp_enqueue_style( 'solo-booking-style' );
		Fonts::enqueue();
	}
}
