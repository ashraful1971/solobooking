<?php

namespace Techimium\SoloBooking\Hooks\Filters;

use Techimium\SoloBooking\Constants\HookNames;
use Techimium\SoloBooking\Constants\HookTypes;
use Techimium\SoloBooking\Hooks\BaseHook;

class MailFromName extends BaseHook
{
    public function get_name()
    {
        return HookNames::WP_MAIL_FROM_NAME;
    }

    public function get_type()
    {
        return HookTypes::FILTER;
    }

    public function handle(...$args)
    {
        return bloginfo('name');
    }
}
