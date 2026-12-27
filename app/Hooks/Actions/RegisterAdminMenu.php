<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\WordPress\Hook;
use Techimium\SoloBooking\Core\WordPress\Menu;

/**
 * Adds the plugin's menu.
 *
 * @since 1.0.0
 */
class RegisterAdminMenu extends Hook {

	/**
	 * Get the WordPress hook to listen to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getName(): string {
		return 'admin_menu';
	}

	/**
	 * Get the hook type.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getType(): string {
		return self::ACTION;
	}

	/**
	 * Add the entries of config/menu.php.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed ...$args Arguments the hook passes.
	 * @return void
	 */
	public function handle( ...$args ): void {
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
