<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Hooks\BaseHook;

class RegisterLanguageDomain extends BaseHook {

	public function get_name() {
		return 'init';
	}

	public function get_type() {
		return static::ACTION;
	}

	public function handle( ...$args ) {
		load_plugin_textdomain(
			'solo-booking',
			false,
			dirname( plugin_basename( SOLO_BOOKING_PLUGIN_FILE ) ) . '/languages'
		);
	}
}
