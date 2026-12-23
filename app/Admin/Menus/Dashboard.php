<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Admin\Menus;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\WordPress\Menu;

class Dashboard extends Menu {

	public function type(): string {
		return static::SUB_MENU;
	}

	public function parentSlug(): ?string {
		return 'solo-booking';
	}

	public function pageTitle(): string {
		return __( 'Dashboard', 'solo-booking' );
	}

	public function menuTitle(): string {
		return __( 'Dashboard', 'solo-booking' );
	}

	public function capability(): string {
		return 'manage_options';
	}

	public function menuSlug(): string {
		return 'solo-booking#/dashboard';
	}
}
