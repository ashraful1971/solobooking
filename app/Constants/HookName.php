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

	/** Args: Booking, bool awaiting a card payment, array{source?: string, notify_customer?: bool}. */
	public const BOOKING_CREATED = 'solo_booking/booking_created';

	/** The owner recorded a cash payment. Args: Booking, Payment. */
	public const BOOKING_PAID = 'solo_booking/booking_paid';

	/** Args: Booking, string previous start in local time. */
	public const BOOKING_RESCHEDULED = 'solo_booking/booking_rescheduled';

	/** Args: Booking, bool cancelled by the client. */
	public const BOOKING_CANCELLED = 'solo_booking/booking_cancelled';

	/** Args: Booking. */
	public const BOOKING_CANCELLED_BY_CUSTOMER = 'solo_booking/booking_cancelled_by_customer';

	/** A card payment arrived. Args: Booking, int payment id. */
	public const PAYMENT_COMPLETED = 'solo_booking/payment_completed';

	/** A paid booking could not be approved and must be refunded. Args: Booking, int payment id. */
	public const PAYMENT_CONFLICT = 'solo_booking/payment_conflict';

	/** Args: Booking. */
	public const REMINDER_SENT = 'solo_booking/reminder_sent';
}
