<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middleware;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Middleware;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;
use WP_Error;

/**
 * Limits how often one visitor may call a public endpoint. Administrators are exempt.
 *
 * Declare it with a bucket and the requests allowed per minute, e.g.
 * `RateLimitMiddleware::class . ':slots,60'`. Each bucket counts on its own.
 *
 * @since 1.0.0
 */
class RateLimitMiddleware implements Middleware {

	/**
	 * Check the request and count it.
	 *
	 * @since 1.0.0
	 *
	 * @param Request $request       The request.
	 * @param string  ...$parameters Bucket name, then the requests allowed per minute.
	 * @return true|WP_Error
	 */
	public function handle( Request $request, string ...$parameters ) {
		if ( current_user_can( 'manage_options' ) ) {
			return true;
		}

		[ $bucket, $limit ] = $parameters;

		$key   = 'sb_rate_' . $bucket . '_' . md5( $this->clientIp() );
		$count = (int) get_transient( $key );

		if ( $count >= (int) $limit ) {
			return new WP_Error(
				'too_many_requests',
				esc_html__( 'Too many requests. Please try again later.', 'solo-booking' ),
				[ 'status' => Response::TOO_MANY_REQUESTS ]
			);
		}

		set_transient( $key, $count + 1, MINUTE_IN_SECONDS );

		return true;
	}

	/**
	 * Get the visitor's IP address. A forwarded address counts only behind a declared proxy.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	private function clientIp(): string {
		if ( defined( 'SOLO_BOOKING_TRUSTED_PROXY' ) && SOLO_BOOKING_TRUSTED_PROXY && ! empty( $_SERVER['HTTP_X_FORWARDED_FOR'] ) ) {
			// The trusted proxy appends the address it saw; earlier entries are client-supplied.
			$hops = explode( ',', sanitize_text_field( wp_unslash( $_SERVER['HTTP_X_FORWARDED_FOR'] ) ) );

			return trim( end( $hops ) );
		}

		return isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : 'unknown';
	}
}
