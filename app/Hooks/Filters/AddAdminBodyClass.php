<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Filters;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\WordPress\Hook;

/**
 * Marks the plugin's admin screens so the page canvas can take the design-system colour.
 *
 * @since 1.0.0
 */
class AddAdminBodyClass extends Hook {

	/**
	 * Get the WordPress hook to listen to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getName(): string {
		return 'admin_body_class';
	}

	/**
	 * Get the hook type.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getType(): string {
		return self::FILTER;
	}

	/**
	 * Add the class on the plugin's own pages.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed ...$args Arguments the hook passes.
	 * @return string
	 */
	public function handle( ...$args ) {
		$classes = (string) ( $args[0] ?? '' );
		$screen  = function_exists( 'get_current_screen' ) ? get_current_screen() : null;

		if ( $screen && strpos( (string) $screen->id, 'solo-booking' ) !== false ) {
			$classes .= ' sb-admin-screen';
		}

		return $classes;
	}
}
