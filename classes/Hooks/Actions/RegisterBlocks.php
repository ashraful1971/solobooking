<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Hooks\BaseHook;
use Techimium\SoloBooking\Shortcodes\BookingForm;

class RegisterBlocks extends BaseHook {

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
			wp_set_script_translations( $block->editor_script_handles[0], 'solo-booking', SOLO_BOOKING_PLUGIN_PATH . 'languages' );
		}
	}

	public function render(): string {
		return ( new BookingForm() )->callback( array() );
	}
}
