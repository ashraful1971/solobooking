<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\WordPress;

defined( 'ABSPATH' ) || exit;

abstract class Menu {

	const MAIN_MENU = 'main-menu';
	const SUB_MENU  = 'sub-menu';

	/**
	 * Type of menu: 'main-menu' or 'sub-menu'.
	 *
	 * @return string
	 */
	abstract public function type(): string;

	/**
	 * Page title shown on the menu page.
	 *
	 * @return string
	 */
	abstract public function pageTitle(): string;

	/**
	 * Menu title shown in the sidebar.
	 *
	 * @return string
	 */
	abstract public function menuTitle(): string;

	/**
	 * Capability required to access this menu.
	 *
	 * @return string
	 */
	abstract public function capability(): string;

	/**
	 * Unique slug for this menu.
	 *
	 * @return string
	 */
	abstract public function menuSlug(): string;

	/**
	 * Callback function to render the page.
	 *
	 * @return callable
	 */
	public function callback(): callable {
		return function () {};
	}

	/**
	 * Optional icon for main menu.
	 *
	 * @return string|null
	 */
	public function icon(): ?string {
		return null;
	}

	/**
	 * Optional menu position.
	 *
	 * @return int|null
	 */
	public function position(): ?int {
		return null;
	}

	/**
	 * Parent menu slug (for submenu).
	 *
	 * @return string|null
	 */
	public function parentSlug(): ?string {
		return null;
	}

	/**
	 * Add the menu to WordPress admin.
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
