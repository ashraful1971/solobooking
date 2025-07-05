<?php

namespace Techimium\SoloBooking\Hooks\Actions;

use Techimium\SoloBooking\Hooks\BaseHook;
use Techimium\SoloBooking\Services\Route;

class RegisterRestApi extends BaseHook
{
    public function get_name()
    {
        return 'rest_api_init';
    }

    public function get_type()
    {
        return static::ACTION;
    }

    public function handle(...$args)
    {
        $routes = Route::get_routes();

        foreach ($routes as $route) {
            $route->register();
        }
    }
}
