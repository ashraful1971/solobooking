<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\Hooks\BaseHook;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\Enums\BookingStatus;

class ExpirePendingBookings extends BaseHook {

	private const CRON_HOOK = 'solo_booking_expire_pending';

	public function get_name() {
		return self::CRON_HOOK;
	}

	public function get_type() {
		return static::ACTION;
	}

	public function handle( ...$args ) {
		$cutoff = ( new DateTimeImmutable( 'now', new DateTimeZone( 'UTC' ) ) )
			->modify( '-24 hours' )
			->format( 'Y-m-d H:i:s' );

		Booking::query()
			->where( 'status', BookingStatus::PENDING )
			->where( 'created_at', '<', $cutoff )
			->update( array( 'status' => BookingStatus::EXPIRED ) );
	}

	public static function schedule(): void {
		if ( ! wp_next_scheduled( self::CRON_HOOK ) ) {
			wp_schedule_event( time(), 'hourly', self::CRON_HOOK );
		}
	}

	public static function unschedule(): void {
		$timestamp = wp_next_scheduled( self::CRON_HOOK );
		if ( $timestamp ) {
			wp_unschedule_event( $timestamp, self::CRON_HOOK );
		}
	}
}
