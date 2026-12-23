<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Routing\Route;
use Techimium\SoloBooking\Core\WordPress\Hook;

class RegisterRestApi extends Hook {

	public function getName(): string {
		return 'rest_api_init';
	}

	public function getType(): string {
		return self::ACTION;
	}

	public function handle( ...$args ) {
		$routes = Route::getRoutes();

		foreach ( $routes as $route ) {
			$route->register();
		}
	}
}
