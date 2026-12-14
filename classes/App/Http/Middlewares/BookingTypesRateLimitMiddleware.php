<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middlewares;

defined( 'ABSPATH' ) || exit;

/**
 * Rate limit for GET /all_booking_types — fetched once per page load, so 20/60s
 * is generous for a legitimate visitor. See the add-public-endpoint-rate-limits
 * change design for the full rationale.
 */
class BookingTypesRateLimitMiddleware extends RateLimitMiddleware {

	protected string $keyPrefix  = 'sb_rate_types_';
	protected int $maxRequests   = 60;
	protected int $windowSeconds = 60;
}
