<?php

namespace Techimium\SoloBooking\Hooks\Actions;

use Techimium\SoloBooking\Hooks\BaseHook;
use Techimium\SoloBooking\Menus\BookingTypes;
use Techimium\SoloBooking\Menus\Home;
use Techimium\SoloBooking\Menus\Menu;
use Techimium\SoloBooking\Menus\Root;

class RegisterAdminMenu extends BaseHook
{
    public function get_name()
    {
        return 'admin_menu';
    }

    public function get_type()
    {
        return static::ACTION;
    }

    public function handle(...$args)
    {
        $menus = require_once SOLO_BOOKING_PLUGIN_PATH . '/configs/menu.php';

        foreach ($menus as $menu) {
            if(!class_exists($menu)) continue;
            if(!is_subclass_of($menu, Menu::class)) continue;
            
            (new $menu())->add();
        }

        remove_submenu_page('solo-booking', 'solo-booking');
    }
}
