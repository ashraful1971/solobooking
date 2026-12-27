<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Admin\Menus;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\WordPress\Menu;

/**
 * The Dashboard menu entry.
 *
 * @since 1.0.0
 */
class Dashboard extends Menu {

	/**
	 * Get the kind of menu entry.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function type(): string {
		return static::SUB_MENU;
	}

	/**
	 * Get the slug of the menu this entry belongs to.
	 *
	 * @since 1.0.0
	 *
	 * @return string|null
	 */
	public function parentSlug(): ?string {
		return 'solo-booking';
	}

	/**
	 * Get the title of the page.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function pageTitle(): string {
		return __( 'Dashboard', 'solo-booking' );
	}

	/**
	 * Get the text shown in the menu.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function menuTitle(): string {
		return __( 'Dashboard', 'solo-booking' );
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
		return 'solo-booking#/dashboard';
	}
}
