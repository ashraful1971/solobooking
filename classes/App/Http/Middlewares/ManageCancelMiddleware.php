<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Middlewares;

defined( 'ABSPATH' ) || exit;

/** Public nonce check plus a strict per-IP limit for POST /manage/{token}/cancel. */
class ManageCancelMiddleware extends PublicBookingMiddleware {

	protected string $keyPrefix  = 'sb_rate_cancel_';
	protected int $maxRequests   = 10;
	protected int $windowSeconds = 60;
}
