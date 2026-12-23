<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\WordPress\Hook;
use Techimium\SoloBooking\Core\WordPress\Menu;

class RegisterAdminMenu extends Hook {

	public function getName(): string {
		return 'admin_menu';
	}

	public function getType(): string {
		return self::ACTION;
	}

	public function handle( ...$args ) {
		$menus = require_once SOLO_BOOKING_PLUGIN_PATH . '/config/menu.php';

		foreach ( $menus as $menu ) {
			if ( ! class_exists( $menu ) ) {
				continue;
			}
			if ( ! is_subclass_of( $menu, Menu::class ) ) {
				continue;
			}

			( new $menu() )->add();
		}

		remove_submenu_page( 'solo-booking', 'solo-booking' );
	}
}
