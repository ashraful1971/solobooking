<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middlewares;

defined( 'ABSPATH' ) || exit;

/** Rate limit for GET /manage/{token}: generous for a customer, hostile to token guessing. */
class ManageRateLimitMiddleware extends RateLimitMiddleware {

	protected string $keyPrefix  = 'sb_rate_manage_';
	protected int $maxRequests   = 60;
	protected int $windowSeconds = 60;
}
