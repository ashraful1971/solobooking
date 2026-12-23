<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Admin\Menus;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\WordPress\Menu;

class Root extends Menu {

	public function type(): string {
		return static::MAIN_MENU;
	}

	public function pageTitle(): string {
		return __( 'Solo Booking', 'solo-booking' );
	}

	public function menuTitle(): string {
		return __( 'Solo Booking', 'solo-booking' );
	}

	public function capability(): string {
		return 'manage_options';
	}

	public function menuSlug(): string {
		return 'solo-booking';
	}

	public function callback(): callable {
		return function () {
			echo '<div id="solo-booking"></div>';
		};
	}

	public function icon(): ?string {
		return 'dashicons-calendar-alt';
	}

	public function position(): ?int {
		return 2;
	}
}
