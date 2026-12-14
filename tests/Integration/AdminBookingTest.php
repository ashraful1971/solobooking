<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Exception;
use Techimium\SoloBooking\App\Exceptions\ModelNotFoundException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Services\BookingService;
use Techimium\SoloBooking\Enums\BookingStatus;
use function Techimium\SoloBooking\app;

class AdminBookingTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
	}

	private function payload( BookingType $type, string $startTime, array $overrides = array() ): array {
		return array_merge(
			array(
				'booking_type_id' => $type->id,
				'name'            => 'Walk-in',
				'phone'           => '555',
				'email'           => 'walkin@example.com',
				'date'            => $this->futureDate(),
				'start_time'      => $startTime,
			),
			$overrides
		);
	}

	private function service(): BookingService {
		return app( BookingService::class );
	}

	public function test_admin_create_returns_the_stored_booking_priced_from_its_type(): void {
		$type = $this->createBookingType();

		$booking = $this->service()->createFromAdmin( $this->payload( $type, '10:00:00-11:00:00' ) );

		$this->assertInstanceOf( Booking::class, $booking );
		$this->assertSame( 5000, $booking->amount );
		$this->assertSame( 2000, $booking->paid_amount );
		$this->assertSame( BookingStatus::PENDING, $booking->status );
		$this->assertSame( $this->futureDate() . ' 11:00:00', $booking->end_local );
		$this->assertSame( $booking->id, Booking::find( $booking->id )->id );
	}

	public function test_admin_create_refuses_a_taken_slot(): void {
		$type = $this->createBookingType();
		$this->service()->createFromAdmin( $this->payload( $type, '10:00:00-11:00:00' ) );

		try {
			$this->service()->createFromAdmin( $this->payload( $type, '10:00:00-11:00:00' ) );
			$this->fail( 'Expected a conflict.' );
		} catch ( Exception $e ) {
			$this->assertSame( 409, $e->getCode() );
		}

		$this->assertSame( 1, Booking::query()->count() );
	}

	public function test_an_ordinary_edit_keeps_the_financial_record_but_a_service_change_reprices(): void {
		$type    = $this->createBookingType();
		$booking = $this->service()->createFromAdmin( $this->payload( $type, '10:00:00-11:00:00' ) );
		BookingType::query()->where( 'id', $type->id )->update( array( 'price' => 9999 ) );

		$edited = $this->service()->updateFromAdmin( $booking->id, $this->payload( $type, '10:00', array( 'name' => 'Renamed' ) ) );

		$this->assertSame( 'Renamed', $edited->name );
		$this->assertSame( 5000, $edited->amount );

		$other    = $this->createBookingType( array( 'price' => 1000, 'deposit_amount' => 100 ) );
		$repriced = $this->service()->updateFromAdmin( $booking->id, $this->payload( $other, '10:00' ) );

		$this->assertSame( 1000, $repriced->amount );
		$this->assertSame( 100, $repriced->paid_amount );
	}

	public function test_missing_bookings_are_404s(): void {
		$type = $this->createBookingType();

		foreach ( array( 'cancel', 'delete' ) as $method ) {
			try {
				$this->service()->$method( 424242 );
				$this->fail( "$method did not throw." );
			} catch ( ModelNotFoundException $e ) {
				$this->assertSame( 404, $e->getCode() );
			}
		}

		$this->expectException( ModelNotFoundException::class );
		$this->service()->updateFromAdmin( 424242, $this->payload( $type, '10:00' ) );
	}

	public function test_cancelling_twice_is_a_conflict(): void {
		$booking = $this->service()->createFromAdmin( $this->payload( $this->createBookingType(), '10:00:00-11:00:00' ) );

		$this->service()->cancel( $booking->id );
		$this->assertSame( BookingStatus::CANCELLED, Booking::find( $booking->id )->status );

		$this->expectExceptionCode( 409 );
		$this->service()->cancel( $booking->id );
	}
}
