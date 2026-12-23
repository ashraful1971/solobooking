<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;

class PendingExpiryTest extends IntegrationTestCase {

	private function pendingBookingCreatedMinutesAgo( int $minutes ): int {
		$type = $this->createBookingType();
		$date = $this->futureDate();

		$paymentId = Payment::create(
			array(
				'amount' => 2000,
				'method' => PaymentMethod::STRIPE,
				'status' => PaymentStatus::PENDING,
			)
		)->id;

		$id = (int) Booking::query()->create(
			array(
				'booking_type_id' => (int) $type->id,
				'payment_id'      => $paymentId,
				'name'            => 'Jane',
				'phone'           => '1',
				'email'           => 'j@example.com',
				'start_local'     => "$date 10:00:00",
				'end_local'       => "$date 11:00:00",
				'start_utc'       => "$date 10:00:00",
				'end_utc'         => "$date 11:00:00",
				'business_tz'     => 'UTC',
				'status'          => BookingStatus::PENDING,
			)
		);
		$this->setTimestamp( 'sb_bookings', $id, 'created_at', gmdate( 'Y-m-d H:i:s', time() - $minutes * 60 ) );

		return $id;
	}

	public function test_a_pending_booking_older_than_thirty_minutes_expires(): void {
		$id = $this->pendingBookingCreatedMinutesAgo( 31 );

		( new ExpirePendingBookings() )->handle();

		$this->assertSame( BookingStatus::EXPIRED, Booking::query()->find( $id )->status );
	}

	public function test_a_recent_pending_booking_keeps_holding_its_slot(): void {
		$id = $this->pendingBookingCreatedMinutesAgo( 20 );

		( new ExpirePendingBookings() )->handle();

		$this->assertSame( BookingStatus::PENDING, Booking::query()->find( $id )->status );
	}

	public function test_the_cron_runs_often_enough_for_the_hold_window(): void {
		$schedules = wp_get_schedules();

		$this->assertArrayHasKey( ExpirePendingBookings::RECURRENCE, $schedules );
		$this->assertLessThanOrEqual( 5 * MINUTE_IN_SECONDS, $schedules[ ExpirePendingBookings::RECURRENCE ]['interval'] );

		ExpirePendingBookings::unschedule();
		ExpirePendingBookings::schedule();

		$event = wp_get_scheduled_event( 'solo_booking_expire_pending' );
		$this->assertSame( ExpirePendingBookings::RECURRENCE, $event->schedule );
	}

	public function test_an_hourly_schedule_from_an_earlier_version_is_replaced(): void {
		ExpirePendingBookings::unschedule();
		wp_schedule_event( time(), 'hourly', 'solo_booking_expire_pending' );

		ExpirePendingBookings::schedule();

		$this->assertSame( ExpirePendingBookings::RECURRENCE, wp_get_scheduled_event( 'solo_booking_expire_pending' )->schedule );
	}
}
