<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Hooks\Actions\SendBookingReminders;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\App\Services\Booking\ReminderService;
use function Techimium\SoloBooking\app;

class ReminderTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->setOption( 'reminder_hours', '24' );
		$this->captureMail();
	}

	/** A booking starting $hoursAhead from now, created long enough ago for a reminder to make sense. */
	private function bookingStartingIn( int $hoursAhead, array $overrides = array() ): Booking {
		$type  = $this->createBookingType( array( 'price' => 0 ) );
		$start = gmdate( 'Y-m-d H:i:s', time() + $hoursAhead * HOUR_IN_SECONDS );
		$end   = gmdate( 'Y-m-d H:i:s', time() + ( $hoursAhead + 1 ) * HOUR_IN_SECONDS );

		$booking = Booking::create(
			array_merge(
				array(
					'booking_type_id' => $type->id,
					'name'            => 'Jane Doe',
					'phone'           => '1',
					'email'           => 'jane@example.com',
					'start_local'     => $start,
					'end_local'       => $end,
					'start_utc'       => $start,
					'end_utc'         => $end,
					'business_tz'     => 'UTC',
					'status'          => BookingStatus::APPROVED,
				),
				$overrides
			)
		);
		$this->setTimestamp( 'sb_bookings', $booking->id, 'created_at', gmdate( 'Y-m-d H:i:s', strtotime( '-3 days' ) ) );

		return Booking::findOrFail( $booking->id );
	}

	private function sweep(): int {
		return app( ReminderService::class )->sendDue();
	}

	public function test_a_booking_inside_the_window_is_reminded_exactly_once(): void {
		$booking = $this->bookingStartingIn( 20 );
		$fired   = 0;
		add_action(
			'solo_booking/reminder_sent',
			static function () use ( &$fired ) {
				++$fired;
			}
		);

		$this->assertSame( 1, $this->sweep() );
		$this->assertSame( 0, $this->sweep() );

		$mail = $this->mailTo( 'jane@example.com' );
		$this->assertCount( 1, $mail );
		$this->assertSame( 'Reminder: your upcoming booking', $mail[0]['subject'] );
		$this->assertStringContainsString( 'sb_manage=', $mail[0]['message'] );
		$this->assertNotNull( Booking::find( $booking->id )->reminder_sent_at );
		$this->assertSame( 1, $fired );
	}

	public function test_bookings_outside_the_window_wait(): void {
		$this->bookingStartingIn( 30 );

		$this->assertSame( 0, $this->sweep() );
		$this->assertSame( array(), $this->sentMail );
	}

	public function test_cancelled_pending_and_past_bookings_get_no_reminder(): void {
		$this->bookingStartingIn( 20, array( 'status' => BookingStatus::CANCELLED ) );
		$this->bookingStartingIn( 21, array( 'status' => BookingStatus::PENDING ) );
		$this->bookingStartingIn( -2 );

		$this->assertSame( 0, $this->sweep() );
		$this->assertSame( array(), $this->sentMail );
	}

	public function test_a_booking_made_inside_the_window_is_not_reminded(): void {
		$booking = $this->bookingStartingIn( 5 );
		$this->setTimestamp( 'sb_bookings', $booking->id, 'created_at', gmdate( 'Y-m-d H:i:s', strtotime( '-1 hour' ) ) );

		$this->assertSame( 0, $this->sweep() );
	}

	public function test_zero_hours_turns_reminders_off(): void {
		$this->setOption( 'reminder_hours', '0' );
		$this->bookingStartingIn( 2 );

		$this->assertSame( 0, $this->sweep() );
		$this->assertSame( array(), $this->sentMail );
	}

	public function test_a_cancelled_booking_is_not_reminded_after_the_fact(): void {
		$booking = $this->bookingStartingIn( 20 );
		app( BookingService::class )->cancel( $booking->id );
		$this->sentMail = array();

		$this->assertSame( 0, $this->sweep() );
	}

	public function test_the_cron_hook_runs_the_sweep_and_is_scheduled_at_least_every_15_minutes(): void {
		$this->bookingStartingIn( 20 );

		do_action( SendBookingReminders::CRON_HOOK );
		SendBookingReminders::schedule();
		$event = wp_get_scheduled_event( SendBookingReminders::CRON_HOOK );

		$this->assertCount( 1, $this->mailTo( 'jane@example.com' ) );
		$this->assertNotFalse( $event );
		$this->assertLessThanOrEqual( 15 * MINUTE_IN_SECONDS, wp_get_schedules()[ $event->schedule ]['interval'] );
	}

	public function test_an_admin_reschedule_resets_the_reminder_and_tells_the_customer(): void {
		$booking = $this->bookingStartingIn( 20 );
		$this->sweep();
		$this->sentMail = array();

		$date = $this->futureDate();
		app( BookingService::class )->updateFromAdmin(
			$booking->id,
			array(
				'booking_type_id' => $booking->booking_type_id,
				'name'            => 'Jane Doe',
				'phone'           => '1',
				'email'           => 'jane@example.com',
				'date'            => $date,
				'start_time'      => '14:00',
			)
		);

		$fresh = Booking::find( $booking->id );
		$this->assertNull( $fresh->reminder_sent_at );
		$this->assertSame( "$date 14:00:00", $fresh->start_local );

		$mail = $this->mailTo( 'jane@example.com' );
		$this->assertCount( 1, $mail );
		$this->assertSame( 'Your booking has a new time', $mail[0]['subject'] );
		$this->assertStringContainsString( '2:00 pm', $mail[0]['message'] );
	}

	public function test_editing_without_changing_the_time_sends_no_reschedule_email(): void {
		$booking = $this->bookingStartingIn( 20 );

		app( BookingService::class )->updateFromAdmin(
			$booking->id,
			array(
				'booking_type_id' => $booking->booking_type_id,
				'name'            => 'Renamed',
				'phone'           => '1',
				'email'           => 'jane@example.com',
				'date'            => substr( $booking->start_local, 0, 10 ),
				'start_time'      => substr( $booking->start_local, 11, 8 ),
			)
		);

		$this->assertSame( array(), $this->sentMail );
	}
}
