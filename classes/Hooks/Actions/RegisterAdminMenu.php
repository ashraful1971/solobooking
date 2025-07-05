<?php

namespace Techimium\SoloBooking\Hooks\Actions;

use Techimium\SoloBooking\Hooks\BaseHook;
use Techimium\SoloBooking\Menus\Home;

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
        (new Home())->add();
    }
}
