<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Routing\Route;
use Techimium\SoloBooking\Core\WordPress\Hook;

class RegisterRestApi extends Hook {

	public function get_name() {
		return 'rest_api_init';
	}

	public function get_type() {
		return static::ACTION;
	}

	public function handle( ...$args ) {
		$routes = Route::get_routes();

		foreach ( $routes as $route ) {
			$route->register();
		}
	}
}
