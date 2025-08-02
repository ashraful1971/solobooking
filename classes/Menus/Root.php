<?php

namespace Techimium\SoloBooking\Menus;

class Root extends Menu
{
    public function type(): string
    {
        return static::MAIN_MENU;
    }

    public function page_title(): string
    {
        return 'Solo Booking';
    }

    public function menu_title(): string
    {
        return 'Solo Booking';
    }

    public function capability(): string
    {
        return 'manage_options';
    }

    public function menu_slug(): string
    {
        return 'solo-booking';
    }

    public function callback(): callable
    {
        return function () {
            echo '<div id="solo-booking"></div>';
        };
    }

    public function icon(): ?string
    {
        // $svg = file_get_contents(SOLO_BOOKING_WORKING_DIRECTORY . '/resources/assets/images/logo.svg');
        // $svg = str_replace('<svg', '<svg style="fill: none"', $svg);
        // return 'data:image/svg+xml;base64,' . base64_encode($svg);
        
        return 'dashicons-calendar-alt';
    }

    public function position(): ?int
    {
        return 2;
    }
}
