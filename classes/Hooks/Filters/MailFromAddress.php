<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\Filters;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Constants\HookNames;
use Techimium\SoloBooking\Hooks\BaseHook;

class MailFromAddress extends BaseHook {

	public function get_name() {
		return HookNames::WP_MAIL_FROM;
	}

	public function get_type() {
		return static::FILTER;
	}

	public function handle( ...$args ) {
		return get_option( 'admin_email' );
	}
}
