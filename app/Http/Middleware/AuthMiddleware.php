<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middleware;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Middleware;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;
use WP_Error;

/**
 * Lets only administrators through. WordPress has already checked the REST cookie nonce.
 *
 * @since 1.0.0
 */
class AuthMiddleware implements Middleware {

	/**
	 * Check the request.
	 *
	 * @since 1.0.0
	 *
	 * @param Request $request       The request.
	 * @param string  ...$parameters Not used.
	 * @return true|WP_Error
	 */
	public function handle( Request $request, string ...$parameters ) {
		if ( current_user_can( 'manage_options' ) ) {
			return true;
		}

		return new WP_Error(
			'rest_forbidden',
			esc_html__( 'You are not authorized for this action.', 'solo-booking' ),
			[ 'status' => Response::FORBIDDEN ]
		);
	}
}
