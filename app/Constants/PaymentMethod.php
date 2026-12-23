<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

final class PaymentMethod {

	const STRIPE = 'stripe';
	const CASH   = 'cash';
}
