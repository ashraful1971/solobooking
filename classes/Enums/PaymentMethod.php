<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Enums;

enum PaymentMethod: string {

	case STRIPE = 'stripe';
	case CASH   = 'cash';
}
