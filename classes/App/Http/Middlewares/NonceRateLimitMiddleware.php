<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middlewares;

defined( 'ABSPATH' ) || exit;

/**
 * Rate limit for GET /nonce. Looser than the booking-submission limit since a
 * legitimate visitor fetches a nonce once per page load (or on every form open),
 * not just once per visit — see the add-public-endpoint-rate-limits change design.
 */
class NonceRateLimitMiddleware extends RateLimitMiddleware {

	protected string $keyPrefix  = 'sb_rate_nonce_';
	protected int $maxRequests   = 20;
	protected int $windowSeconds = 60;
}
