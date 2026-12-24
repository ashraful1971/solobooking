<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Admin\Menus;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\WordPress\Menu;

/**
 * The plugin's top-level menu; every entry opens the same React app.
 *
 * @since 1.0.0
 */
class Root extends Menu {

	/**
	 * Get the kind of menu entry.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function type(): string {
		return static::MAIN_MENU;
	}

	/**
	 * Get the title of the page.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function pageTitle(): string {
		return __( 'Solo Booking', 'solo-booking' );
	}

	/**
	 * Get the text shown in the menu.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function menuTitle(): string {
		return __( 'Solo Booking', 'solo-booking' );
	}

	/**
	 * Get the capability needed to open the page.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function capability(): string {
		return 'manage_options';
	}

	/**
	 * Get the slug of the page.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function menuSlug(): string {
		return 'solo-booking';
	}

	/**
	 * Get the function that renders the page.
	 *
	 * @since 1.0.0
	 *
	 * @return callable
	 */
	public function callback(): callable {
		return function () {
			echo '<div id="solo-booking"></div>';
		};
	}

	/**
	 * Get the menu icon.
	 *
	 * @since 1.0.0
	 *
	 * @return string|null
	 */
	public function icon(): ?string {
		return 'dashicons-calendar-alt';
	}

	/**
	 * Get the position in the menu.
	 *
	 * @since 1.0.0
	 *
	 * @return int|null
	 */
	public function position(): ?int {
		return 2;
	}
}
