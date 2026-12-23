<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Filters;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\WordPress\Hook;

/** Marks the plugin's admin screens so the page canvas can take the design-system colour. */
class AddAdminBodyClass extends Hook {

	public function getName(): string {
		return 'admin_body_class';
	}

	public function getType(): string {
		return self::FILTER;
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
