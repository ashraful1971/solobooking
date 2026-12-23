<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * Ways to pay.
 *
 * @since 1.0.0
 */
final class PaymentMethod {

	/**
	 * By card through Stripe.
	 *
	 * @since 1.0.0
	 */
	const STRIPE = 'stripe';

	/**
	 * At the appointment.
	 *
	 * @since 1.0.0
	 */
	const CASH = 'cash';
}
