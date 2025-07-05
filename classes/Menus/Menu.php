<?php

namespace Techimium\SoloBooking\Menus;

abstract class Menu
{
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
    abstract public function page_title(): string;

    /**
     * Menu title shown in the sidebar.
     *
     * @return string
     */
    abstract public function menu_title(): string;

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
    abstract public function menu_slug(): string;

    /**
     * Callback function to render the page.
     *
     * @return callable
     */
    abstract public function callback(): callable;

    /**
     * Optional icon for main menu.
     *
     * @return string|null
     */
    public function icon(): ?string
    {
        return null;
    }

    /**
     * Optional menu position.
     *
     * @return int|null
     */
    public function position(): ?int
    {
        return null;
    }

    /**
     * Parent menu slug (for submenu).
     *
     * @return string|null
     */
    public function parent_slug(): ?string
    {
        return null;
    }

    /**
     * Whether this menu should be added.
     *
     * @return bool
     */
    public function is_displayable(): bool
    {
        return true;
    }

    /**
     * Add the menu to WordPress admin.
     *
     * @return void
     */
    public function add(): void
    {
        if (! $this->is_displayable()) {
            return;
        }

        if ($this->type() === static::MAIN_MENU) {
            add_menu_page(
                $this->page_title(),
                $this->menu_title(),
                $this->capability(),
                $this->menu_slug(),
                $this->callback(),
                $this->icon(),
                $this->position()
            );
        } else {
            add_submenu_page(
                $this->parent_slug(),
                $this->page_title(),
                $this->menu_title(),
                $this->capability(),
                $this->menu_slug(),
                $this->callback(),
                $this->position()
            );
        }
    }
}
