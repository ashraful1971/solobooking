<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middlewares;

defined( 'ABSPATH' ) || exit;

/**
 * Rate limit for GET /bookings/slots. A legitimate visitor may browse several
 * calendar months looking for availability, so this is looser than the
 * booking-submission limit while still bounding a scripted scrape across
 * arbitrary type/month/year combinations. See the add-public-endpoint-rate-limits
 * change design for the full rationale.
 */
class SlotsRateLimitMiddleware extends RateLimitMiddleware {

	protected string $keyPrefix  = 'sb_rate_slots_';
	protected int $maxRequests   = 30;
	protected int $windowSeconds = 60;
}
