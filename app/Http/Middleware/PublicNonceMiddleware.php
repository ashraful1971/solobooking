<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middleware;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Middleware;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;
use WP_Error;

/**
 * Requires the booking form's nonce on public endpoints that write.
 *
 * @since 1.0.0
 */
class PublicNonceMiddleware implements Middleware {

	/**
	 * Nonce action shared with the booking form.
	 *
	 * @since 1.0.0
	 */
	public const ACTION = 'solo_booking_public';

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
		if ( wp_verify_nonce( (string) $request->header( 'X-SB-Nonce' ), self::ACTION ) ) {
			return true;
		}

		return new WP_Error(
			'rest_forbidden',
			esc_html__( 'Invalid or missing nonce.', 'solo-booking' ),
			[ 'status' => Response::FORBIDDEN ]
		);
	}
}
