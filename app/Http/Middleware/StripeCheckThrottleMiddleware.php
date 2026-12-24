<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middleware;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Middleware;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;
use WP_Error;

/**
 * Limits how often one administrator may trigger the Stripe connection check.
 *
 * Each check is an outbound Stripe call, and RateLimitMiddleware exempts administrators.
 *
 * @since 1.0.0
 */
class StripeCheckThrottleMiddleware implements Middleware {

	/**
	 * Checks allowed per user and minute.
	 *
	 * @since 1.0.0
	 */
	private const MAX_REQUESTS = 6;

	/**
	 * Check the request and count it.
	 *
	 * @since 1.0.0
	 *
	 * @param Request $request       The request.
	 * @param string  ...$parameters Not used.
	 * @return true|WP_Error
	 */
	public function handle( Request $request, string ...$parameters ) {
		$key   = 'sb_stripe_check_' . get_current_user_id();
		$count = (int) get_transient( $key );

		if ( $count >= self::MAX_REQUESTS ) {
			return new WP_Error(
				'too_many_requests',
				esc_html__( 'Too many checks. Wait a minute and try again.', 'solo-booking' ),
				[ 'status' => Response::TOO_MANY_REQUESTS ]
			);
		}

		set_transient( $key, $count + 1, MINUTE_IN_SECONDS );

		return true;
	}
}
