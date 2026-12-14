<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middlewares;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Middleware;
use WP_Error;

class RateLimitMiddleware implements Middleware {

	/**
	 * Transient key prefix, max requests, and window (seconds), overridable per subclass
	 * so each rate-limited route can track its own budget independently — exhausting one
	 * route's limit never eats into another's.
	 */
	protected string $keyPrefix  = 'sb_rate_';
	protected int $maxRequests   = 5;
	protected int $windowSeconds = 60;

	/**
	 * @return bool|\WP_Error
	 */
	public function handle( $request ) {
		if ( current_user_can( 'manage_options' ) ) {
			return true;
		}

		$ip    = $this->getClientIp();
		$key   = $this->keyPrefix . md5( $ip );
		$count = (int) get_transient( $key );

		if ( $count >= $this->maxRequests ) {
			return new WP_Error(
				'too_many_requests',
				esc_html__( 'Too many requests. Please try again later.', 'solo-booking' ),
				array( 'status' => 429 ),
			);
		}

		set_transient( $key, $count + 1, $this->windowSeconds );

		return true;
	}

	private function getClientIp(): string {
		if ( defined( 'SOLO_BOOKING_TRUSTED_PROXY' ) && SOLO_BOOKING_TRUSTED_PROXY && isset( $_SERVER['HTTP_X_FORWARDED_FOR'] ) ) {
			$forwarded = sanitize_text_field( wp_unslash( $_SERVER['HTTP_X_FORWARDED_FOR'] ) );
			if ( '' !== $forwarded ) {
				// The trusted proxy appends the address it saw; earlier entries are client-supplied.
				$hops = explode( ',', $forwarded );

				return trim( (string) end( $hops ) );
			}
		}

		if ( isset( $_SERVER['REMOTE_ADDR'] ) ) {
			return sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) );
		}

		return 'unknown';
	}
}
