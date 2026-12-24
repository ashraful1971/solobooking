<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Routing\Route;
use Techimium\SoloBooking\Core\WordPress\Hook;

/**
 * Registers the REST routes.
 *
 * @since 1.0.0
 */
class RegisterRestApi extends Hook {

	/**
	 * Get the WordPress hook to listen to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getName(): string {
		return 'rest_api_init';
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
	 * Register every route of routes/api.php.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed ...$args Arguments the hook passes.
	 * @return void
	 */
	public function handle( ...$args ): void {
		$routes = Route::getRoutes();

		foreach ( $routes as $route ) {
			$route->register();
		}
	}
}
