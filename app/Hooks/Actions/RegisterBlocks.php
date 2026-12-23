<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\FormDesign;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Shortcodes\BookingForm;
use Techimium\SoloBooking\Core\WordPress\Hook;

class RegisterBlocks extends Hook {

	public function get_name() {
		return 'init';
	}

	public function get_type() {
		return static::ACTION;
	}

	public function handle( ...$args ) {
		$block = register_block_type(
			SOLO_BOOKING_PLUGIN_PATH . 'build/blocks/booking-form',
			array(
				'render_callback' => array( $this, 'render' ),
			)
		);

		if ( $block && ! empty( $block->editor_script_handles ) ) {
			$handle = $block->editor_script_handles[0];
			wp_set_script_translations( $handle, 'solo-booking', SOLO_BOOKING_PLUGIN_PATH . 'languages' );

			add_action(
				'enqueue_block_editor_assets',
				function () use ( $handle ) {
					$this->localizeEditor( $handle );
				}
			);
		}
	}

	/** The editor preview needs only the site design and where to change it: no public API calls. */
	public function localizeEditor( string $handle ): void {
		wp_localize_script(
			$handle,
			'soloBookingBlock',
			array(
				'siteDesign'  => FormDesign::sanitize( Option::get( 'form_design' ) ) ?? FormDesign::FALLBACK,
				'settingsUrl' => admin_url( 'admin.php?page=solo-booking#/settings/booking-form' ),
			)
		);
	}

	/** @param array $attributes */
	public function render( $attributes = array() ): string {
		$design = is_array( $attributes ) && isset( $attributes['design'] ) ? $attributes['design'] : '';

		return ( new BookingForm() )->callback( array( 'design' => $design ) );
	}
}
