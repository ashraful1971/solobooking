<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * Actions the plugin fires for its own subscribers and for other plugins.
 *
 * @since 1.0.0
 */
final class HookName {

	/**
	 * Args: Booking, bool awaiting a card payment, array{source?: string, notify_customer?: bool}.
	 *
	 * @since 1.0.0
	 */
	public const BOOKING_CREATED = 'solo_booking/booking_created';

	/**
	 * The owner recorded a cash payment. Args: Booking, Payment.
	 *
	 * @since 1.0.0
	 */
	public const BOOKING_PAID = 'solo_booking/booking_paid';

	/**
	 * Args: Booking, string previous start in local time.
	 *
	 * @since 1.0.0
	 */
	public const BOOKING_RESCHEDULED = 'solo_booking/booking_rescheduled';

	/**
	 * Args: Booking, bool cancelled by the client.
	 *
	 * @since 1.0.0
	 */
	public const BOOKING_CANCELLED = 'solo_booking/booking_cancelled';

	/**
	 * Args: Booking.
	 *
	 * @since 1.0.0
	 */
	public const BOOKING_CANCELLED_BY_CUSTOMER = 'solo_booking/booking_cancelled_by_customer';

	/**
	 * A card payment arrived. Args: Booking, int payment id.
	 *
	 * @since 1.0.0
	 */
	public const PAYMENT_COMPLETED = 'solo_booking/payment_completed';

	/**
	 * A paid booking could not be approved and must be refunded. Args: Booking, int payment id.
	 *
	 * @since 1.0.0
	 */
	public const PAYMENT_CONFLICT = 'solo_booking/payment_conflict';

	/**
	 * A client disputed a card payment with their bank. Args: Booking, int disputed amount in minor units.
	 *
	 * @since 1.0.0
	 */
	public const PAYMENT_DISPUTED = 'solo_booking/payment_disputed';

	/**
	 * Args: Booking.
	 *
	 * @since 1.0.0
	 */
	public const REMINDER_SENT = 'solo_booking/reminder_sent';
}
