<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

class ExpirePendingBookings extends Hook {

	private const CRON_HOOK = 'solo_booking_expire_pending';

	public const RECURRENCE = 'sb_five_minutes';

	/** How long an unpaid card booking holds its slot. */
	private const HOLD_MINUTES = 30;

	public function __construct() {
		// Must be registered on every request, not just at activation: WP-Cron
		// can only reschedule a recurring event whose schedule it still knows.
		// phpcs:ignore WordPress.WP.CronInterval.CronSchedulesInterval -- 30-minute card holds need a sweep far more often than hourly
		add_filter( 'cron_schedules', array( self::class, 'addCronSchedule' ) );
	}

	public static function addCronSchedule( array $schedules ): array {
		$schedules[ self::RECURRENCE ] = array(
			'interval' => 5 * MINUTE_IN_SECONDS,
			'display'  => __( 'Every five minutes', 'solo-booking' ),
		);

		return $schedules;
	}

	public function get_name() {
		return self::CRON_HOOK;
	}

	public function get_type() {
		return static::ACTION;
	}

	public function handle( ...$args ) {
		$cutoff = ( new DateTimeImmutable( 'now', new DateTimeZone( 'UTC' ) ) )
			->modify( '-' . self::HOLD_MINUTES . ' minutes' )
			->format( 'Y-m-d H:i:s' );

		// Only unpaid card holds expire: a pending booking without a waiting Stripe
		// payment (set by the owner, or cash) holds its slot until the owner acts.
		$cardPaymentIds = Payment::query()
			->where( 'method', PaymentMethod::STRIPE )
			->where( 'status', PaymentStatus::PENDING )
			->pluck( 'id' );

		if ( empty( $cardPaymentIds ) ) {
			return;
		}

		$expired = Booking::query()
			->where( 'status', BookingStatus::PENDING )
			->where( 'created_at', '<', $cutoff )
			->where_in( 'payment_id', array_map( 'intval', $cardPaymentIds ) )
			->update( array( 'status' => BookingStatus::EXPIRED ) );

		if ( $expired ) {
			app( SlotService::class )->flushCache();
		}
	}

	public static function schedule(): void {
		$event = wp_get_scheduled_event( self::CRON_HOOK );

		if ( $event && self::RECURRENCE === $event->schedule ) {
			return;
		}

		self::unschedule();
		wp_schedule_event( time(), self::RECURRENCE, self::CRON_HOOK );
	}

	public static function unschedule(): void {
		$timestamp = wp_next_scheduled( self::CRON_HOOK );
		if ( $timestamp ) {
			wp_unschedule_event( $timestamp, self::CRON_HOOK );
		}
	}
}
