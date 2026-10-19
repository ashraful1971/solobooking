<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Enums;

defined( 'ABSPATH' ) || exit;

final class PaymentStatus {

	const PENDING   = 'pending';
	const COMPLETED = 'completed';
	const REJECTED  = 'rejected';
	const REFUNDED  = 'refunded';
}
