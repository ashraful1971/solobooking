<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\Filters;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Hooks\BaseHook;

/** Marks the plugin's admin screens so the page canvas can take the design-system colour. */
class AddAdminBodyClass extends BaseHook {

	public function get_name() {
		return 'admin_body_class';
	}

	public function get_type() {
		return static::FILTER;
	}

	public function handle( ...$args ) {
		$classes = (string) ( $args[0] ?? '' );
		$screen  = function_exists( 'get_current_screen' ) ? get_current_screen() : null;

		if ( $screen && strpos( (string) $screen->id, 'solo-booking' ) !== false ) {
			$classes .= ' sb-admin-screen';
		}

		return $classes;
	}
}
