<?php

namespace Techimium\SoloBooking\Hooks\Filters;

use Techimium\SoloBooking\Constants\HookNames;
use Techimium\SoloBooking\Constants\HookTypes;
use Techimium\SoloBooking\Hooks\BaseHook;

class MailFromAddress extends BaseHook
{
    public function get_name()
    {
        return HookNames::WP_MAIL_FROM;
    }

    public function get_type()
    {
        return HookTypes::FILTER;
    }

    public function handle(...$args)
    {
        return get_option('admin_email');
    }
}
