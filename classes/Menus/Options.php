<?php

namespace Techimium\SoloBooking\Menus;

class Options extends Menu
{
    public function type(): string
    {
        return static::SUB_MENU;
    }

    public function parent_slug(): ?string
    {
        return 'solo-booking';
    }

    public function page_title(): string
    {
        return 'Options';
    }

    public function menu_title(): string
    {
        return 'Options';
    }

    public function capability(): string
    {
        return 'manage_options';
    }

    public function menu_slug(): string
    {
        return 'solo-booking#/options';
    }
}
