<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\WordPress;

defined( 'ABSPATH' ) || exit;

/**
 * An entry in the WordPress admin menu.
 *
 * @since 1.0.0
 */
abstract class Menu {

	/**
	 * Entry at the top level.
	 *
	 * @since 1.0.0
	 */
	const MAIN_MENU = 'main-menu';

	/**
	 * Entry below another one.
	 *
	 * @since 1.0.0
	 */
	const SUB_MENU = 'sub-menu';

	/**
	 * Type of menu: 'main-menu' or 'sub-menu'.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	abstract public function type(): string;

	/**
	 * Page title shown on the menu page.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	abstract public function pageTitle(): string;

	/**
	 * Menu title shown in the sidebar.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	abstract public function menuTitle(): string;

	/**
	 * Capability required to access this menu.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	abstract public function capability(): string;

	/**
	 * Unique slug for this menu.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	abstract public function menuSlug(): string;

	/**
	 * Callback function to render the page.
	 *
	 * @since 1.0.0
	 *
	 * @return callable
	 */
	public function callback(): callable {
		return function () {};
	}

	/**
	 * Optional icon for main menu.
	 *
	 * @since 1.0.0
	 *
	 * @return string|null
	 */
	public function icon(): ?string {
		return null;
	}

	/**
	 * Optional menu position.
	 *
	 * @since 1.0.0
	 *
	 * @return int|null
	 */
	public function position(): ?int {
		return null;
	}

	/**
	 * Parent menu slug (for submenu).
	 *
	 * @since 1.0.0
	 *
	 * @return string|null
	 */
	public function parentSlug(): ?string {
		return null;
	}

	/**
	 * Add the menu to WordPress admin.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function add(): void {
		if ( $this->type() === static::MAIN_MENU ) {
			add_menu_page(
				$this->pageTitle(),
				$this->menuTitle(),
				$this->capability(),
				$this->menuSlug(),
				$this->callback(),
				$this->icon(),
				$this->position()
			);
		} else {
			add_submenu_page(
				$this->parentSlug(),
				$this->pageTitle(),
				$this->menuTitle(),
				$this->capability(),
				$this->menuSlug(),
				$this->callback(),
				$this->position()
			);
		}
	}
}
