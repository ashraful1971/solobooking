<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * States of a payment.
 *
 * @since 1.0.0
 */
final class PaymentStatus {

	/**
	 * Not received yet.
	 *
	 * @since 1.0.0
	 */
	const PENDING = 'pending';

	/**
	 * Received.
	 *
	 * @since 1.0.0
	 */
	const COMPLETED = 'completed';

	/**
	 * Failed.
	 *
	 * @since 1.0.0
	 */
	const REJECTED = 'rejected';

	/**
	 * Paid back in full.
	 *
	 * @since 1.0.0
	 */
	const REFUNDED = 'refunded';
}
