<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use DateTimeImmutable;
use DateTimeZone;
use Exception;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use function Techimium\SoloBooking\app;

class BufferTimeTest extends IntegrationTestCase {

	private function book( object $type, string $slot ): int {
		$result = app( BookingService::class )->createFromPublic(
			$this->publicPayload( $type, $slot, array( 'payment_method' => PaymentMethod::CASH ) )
		);

		return (int) $result['booking_id'];
	}

	public function test_a_booking_blocks_the_next_booking_inside_its_own_buffer(): void {
		$buffered = $this->createBookingType( array( 'buffer_time' => 30 ) );
		$plain    = $this->createBookingType( array( 'name' => 'Plain' ) );

		$this->book( $buffered, '12:00:00-13:00:00' );

		$this->expectException( Exception::class );
		$this->expectExceptionCode( 409 );
		$this->book( $plain, '13:00:00-14:00:00' );
	}

	public function test_a_slot_after_the_buffer_is_allowed(): void {
		$buffered = $this->createBookingType( array( 'buffer_time' => 30 ) );
		$plain    = $this->createBookingType( array( 'name' => 'Plain' ) );

		$this->book( $buffered, '12:00:00-13:00:00' );

		$this->assertGreaterThan( 0, $this->book( $plain, '14:00:00-15:00:00' ) );
	}

	public function test_the_global_buffer_applies_to_bookings_whose_type_has_none(): void {
		$date = $this->futureDate();
		$type = $this->createBookingType();
		$this->book( $type, '10:00:00-11:00:00' );

		$tz    = new DateTimeZone( 'UTC' );
		$start = new DateTimeImmutable( "$date 11:00:00", $tz );
		$end   = new DateTimeImmutable( "$date 12:00:00", $tz );

		$this->assertTrue( Booking::isBooked( $start, $end, null, 0, 30 ) );
		$this->assertFalse( Booking::isBooked( $start, $end, null, 0, 0 ) );
	}

	public function test_a_new_slots_own_trailing_buffer_must_not_touch_the_next_booking(): void {
		$date = $this->futureDate();
		$type = $this->createBookingType();
		$this->book( $type, '12:00:00-13:00:00' );

		$tz    = new DateTimeZone( 'UTC' );
		$start = new DateTimeImmutable( "$date 10:45:00", $tz );
		$end   = new DateTimeImmutable( "$date 11:45:00", $tz );

		$this->assertTrue( Booking::isBooked( $start, $end, null, 30 ) );
		$this->assertFalse( Booking::isBooked( $start, $end, null, 0 ) );
		$this->assertFalse( Booking::isBooked( $start->modify( '-15 minutes' ), $end->modify( '-15 minutes' ), null, 30 ) );
	}

	public function test_offered_slots_hide_times_inside_the_buffer(): void {
		$date     = $this->futureDate();
		$buffered = $this->createBookingType( array( 'buffer_time' => 30 ) );
		$plain    = $this->createBookingType( array( 'name' => 'Plain' ) );

		$this->book( $buffered, '12:00:00-13:00:00' );

		$slots = app( SlotService::class )->getMonthlySlots( $plain, (int) substr( $date, 5, 2 ), (int) substr( $date, 0, 4 ) )[ $date ];

		$this->assertNotContains( '13:00:00-14:00:00', $slots );
		$this->assertContains( '14:00:00-15:00:00', $slots );
	}
}
