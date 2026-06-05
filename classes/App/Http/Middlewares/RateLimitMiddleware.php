<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middlewares;

use Techimium\SoloBooking\Core\Contracts\Middleware;
use WP_Error;

class RateLimitMiddleware implements Middleware {

	private const MAX_REQUESTS   = 5;
	private const WINDOW_SECONDS = 60;

	/**
	 * @return bool|\WP_Error
	 */
	public function handle( $request ) {
		$ip    = $this->getClientIp();
		$key   = 'sb_rate_' . md5( $ip );
		$count = (int) get_transient( $key );

		if ( $count >= self::MAX_REQUESTS ) {
			return new WP_Error(
				'too_many_requests',
				esc_html__( 'Too many requests. Please try again later.', 'solo-booking' ),
				array( 'status' => 429 ),
			);
		}

		set_transient( $key, $count + 1, self::WINDOW_SECONDS );

		return true;
	}

	private function getClientIp(): string {
		if ( defined( 'TRUSTED_PROXY' ) && TRUSTED_PROXY ) {
			$forwarded = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
			if ( $forwarded ) {
				return trim( explode( ',', $forwarded )[0] );
			}
		}

		return $_SERVER['REMOTE_ADDR'] ?? 'unknown'; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
	}
}
