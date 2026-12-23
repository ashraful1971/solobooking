<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Hooks\Actions\ExpirePendingBookings;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use function Techimium\SoloBooking\app;

class SlotCacheTest extends IntegrationTestCase {

	private function slotsFor( object $type, string $date ): array {
		$month = (int) substr( $date, 5, 2 );
		$year  = (int) substr( $date, 0, 4 );

		return app( SlotService::class )->getMonthlySlots( $type, $month, $year )[ $date ] ?? array();
	}

	public function test_booking_one_type_removes_the_slot_from_every_types_cached_month(): void {
		$a    = $this->createBookingType( array( 'name' => 'A' ) );
		$b    = $this->createBookingType( array( 'name' => 'B' ) );
		$date = $this->futureDate();

		$this->assertContains( '10:00:00-11:00:00', $this->slotsFor( $a, $date ) );
		$this->assertContains( '10:00:00-11:00:00', $this->slotsFor( $b, $date ) );

		app( BookingService::class )->createFromPublic(
			$this->publicPayload( $a, '10:00:00-11:00:00', array( 'payment_method' => PaymentMethod::CASH ) )
		);

		$this->assertNotContains( '10:00:00-11:00:00', $this->slotsFor( $b, $date ) );
	}

	private function approvedBooking( object $type, string $date ): int {
		$result = app( BookingService::class )->createFromPublic(
			$this->publicPayload( $type, '10:00:00-11:00:00', array( 'payment_method' => PaymentMethod::CASH ) )
		);

		$this->slotsFor( $type, $date );

		return (int) $result['booking_id'];
	}

	public function test_cancelling_frees_the_slot_for_other_types(): void {
		$a    = $this->createBookingType( array( 'name' => 'A' ) );
		$b    = $this->createBookingType( array( 'name' => 'B' ) );
		$date = $this->futureDate();
		$id   = $this->approvedBooking( $a, $date );
		$this->slotsFor( $b, $date );

		app( BookingService::class )->cancel( $id );

		$this->assertContains( '10:00:00-11:00:00', $this->slotsFor( $b, $date ) );
	}

	public function test_deleting_a_booking_through_the_service_frees_the_slot(): void {
		$a    = $this->createBookingType();
		$date = $this->futureDate();
		$id   = $this->approvedBooking( $a, $date );

		app( BookingService::class )->delete( $id );

		$this->assertNull( Booking::query()->find( $id ) );
		$this->assertContains( '10:00:00-11:00:00', $this->slotsFor( $a, $date ) );
	}

	public function test_expiring_pending_bookings_frees_the_slot(): void {
		$a    = $this->createBookingType();
		$date = $this->futureDate();
		$id   = $this->approvedBooking( $a, $date );
		$paymentId = \Techimium\SoloBooking\App\Models\Payment::create(
			array(
				'amount' => 2000,
				'method' => \Techimium\SoloBooking\App\Constants\PaymentMethod::STRIPE,
				'status' => \Techimium\SoloBooking\App\Constants\PaymentStatus::PENDING,
			)
		)->id;
		Booking::query()->where( 'id', $id )->update( array( 'status' => BookingStatus::PENDING, 'payment_id' => $paymentId ) );
		$this->setTimestamp( 'sb_bookings', $id, 'created_at', gmdate( 'Y-m-d H:i:s', time() - 3600 ) );
		$this->slotsFor( $a, $date );

		( new ExpirePendingBookings() )->handle();

		$this->assertContains( '10:00:00-11:00:00', $this->slotsFor( $a, $date ) );
	}

	public function test_changing_an_availability_option_invalidates_the_cache(): void {
		$a    = $this->createBookingType();
		$date = $this->futureDate();
		$this->slotsFor( $a, $date );
		$before = (int) get_option( 'sb_slots_version', 0 );

		$controller = app( \Techimium\SoloBooking\App\Http\Controllers\OptionController::class );
		$controller->store( $this->request( array( 'buffer_after' => '15' ) ) );

		$this->assertGreaterThan( $before, (int) get_option( 'sb_slots_version', 0 ) );
	}

	public function test_editing_a_booking_type_invalidates_the_cache(): void {
		$a = $this->createBookingType();
		$this->slotsFor( $a, $this->futureDate() );
		$before = (int) get_option( 'sb_slots_version', 0 );

		$controller = app( \Techimium\SoloBooking\App\Http\Controllers\BookingTypeController::class );
		$controller->update(
			$this->request(
				array(
					'name'     => 'A',
					'duration' => 30,
				),
				array( 'id' => (int) $a->id )
			)
		);

		$this->assertGreaterThan( $before, (int) get_option( 'sb_slots_version', 0 ) );
		$this->assertSame( 30, (int) BookingType::query()->find( (int) $a->id )->duration );
	}
}
