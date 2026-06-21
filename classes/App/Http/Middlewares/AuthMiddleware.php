<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middlewares;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Middleware;
use WP_Error;

class AuthMiddleware implements Middleware {

	public function handle( $request ) {
		if ( ! current_user_can( 'manage_options' ) ) {
			return new WP_Error( 'rest_forbidden', esc_html__( 'You are not authorized for this action.', 'solo-booking' ), array( 'status' => 403 ) );
		}

		return true;
	}
}
