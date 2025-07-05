<?php

namespace Techimium\SoloBooking\Hooks\Filters;

use Techimium\SoloBooking\Hooks\BaseHook;
use Techimium\SoloBooking\App\Services\Utils;

class BundleScriptAsModule extends BaseHook
{
    public function get_name()
    {
        return 'script_loader_tag';
    }

    public function get_type()
    {
        return static::FILTER;
    }

    public function get_priority()
    {
        return 10;
    }

    public function get_args_count()
    {
        return 2;
    }

    public function handle(...$args)
    {
        list($tag, $handle) = $args;

        if (!Utils::isDevMode()) {
            return $tag;
        }

        if ($handle === 'solo-booking-bundle') {
            $tag = str_replace(' src', ' type="module" src', $tag);
        }

        return $tag;
    }
}
