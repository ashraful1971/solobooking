<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

final class PaymentStatus {

	const PENDING   = 'pending';
	const COMPLETED = 'completed';
	const REJECTED  = 'rejected';
	const REFUNDED  = 'refunded';
}
