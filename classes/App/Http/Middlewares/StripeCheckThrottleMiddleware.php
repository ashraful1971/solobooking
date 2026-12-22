<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middlewares;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Middleware;
use WP_Error;

/**
 * Each connection check is an outbound Stripe call, so it is limited per user. RateLimitMiddleware
 * exempts administrators, and this route is admin-only, hence its own budget.
 */
class StripeCheckThrottleMiddleware implements Middleware {

	private const MAX_REQUESTS   = 6;
	private const WINDOW_SECONDS = 60;

	/**
	 * @return bool|\WP_Error
	 */
	public function handle( $request ) {
		$key   = 'sb_stripe_check_' . get_current_user_id();
		$count = (int) get_transient( $key );

		if ( $count >= self::MAX_REQUESTS ) {
			return new WP_Error(
				'too_many_requests',
				esc_html__( 'Too many checks. Wait a minute and try again.', 'solo-booking' ),
				array( 'status' => 429 )
			);
		}

		set_transient( $key, $count + 1, self::WINDOW_SECONDS );

		return true;
	}
}
