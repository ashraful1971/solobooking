<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middlewares;

defined( 'ABSPATH' ) || exit;

use WP_Error;

/**
 * Public booking endpoints: verify the booking-form nonce, then apply the same
 * per-IP rate limit as RateLimitMiddleware (inherited).
 */
class PublicBookingMiddleware extends RateLimitMiddleware {

	/**
	 * @return bool|\WP_Error
	 */
	public function handle( $request ) {
		$nonce = $request->header( 'X-SB-Nonce' );
		$nonce = is_array( $nonce ) ? ( $nonce[0] ?? '' ) : (string) ( $nonce ?? '' );

		if ( ! wp_verify_nonce( $nonce, 'solo_booking_public' ) ) {
			return new WP_Error(
				'rest_forbidden',
				esc_html__( 'Invalid or missing nonce.', 'solo-booking' ),
				array( 'status' => 403 )
			);
		}

		return parent::handle( $request );
	}
}
