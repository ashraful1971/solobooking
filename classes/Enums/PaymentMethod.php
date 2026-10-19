<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Enums;

defined( 'ABSPATH' ) || exit;

final class PaymentMethod {

	const STRIPE = 'stripe';
	const CASH   = 'cash';
}
