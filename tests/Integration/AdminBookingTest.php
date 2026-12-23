<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Exception;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\Core\Exceptions\ModelNotFoundException;
use function Techimium\SoloBooking\app;

class AdminBookingTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
	}

	private function payload( BookingType $type, string $startTime, array $overrides = [] ): array {
		return array_merge(
			[
				'booking_type_id' => $type->id,
				'name'            => 'Walk-in',
				'phone'           => '555',
				'email'           => 'walkin@example.com',
				'date'            => $this->futureDate(),
				'start_time'      => $startTime,
			],
			$overrides
		);
	}

	private function service(): BookingService {
		return app( BookingService::class );
	}

	public function test_admin_create_returns_the_stored_booking_priced_from_its_type(): void {
		$type = $this->createBookingType();

		$booking = $this->bookAsAdmin( $this->payload( $type, '10:00:00-11:00:00' ) );

		$this->assertInstanceOf( Booking::class, $booking );
		$this->assertSame( 5000, $booking->amount );
		$this->assertSame( 0, $booking->paid_amount );
		$this->assertSame( BookingStatus::APPROVED, $booking->status );
		$this->assertSame( $this->futureDate() . ' 11:00:00', $booking->end_local );
		$this->assertSame( $booking->id, Booking::find( $booking->id )->id );
	}

	public function test_admin_create_refuses_a_taken_slot(): void {
		$type = $this->createBookingType();
		$this->bookAsAdmin( $this->payload( $type, '10:00:00-11:00:00' ) );

		try {
			$this->bookAsAdmin( $this->payload( $type, '10:00:00-11:00:00' ) );
			$this->fail( 'Expected a conflict.' );
		} catch ( Exception $e ) {
			$this->assertSame( 409, $e->getCode() );
		}

		$this->assertSame( 1, Booking::query()->count() );
	}

	public function test_an_ordinary_edit_keeps_the_financial_record_but_a_service_change_reprices(): void {
		$type    = $this->createBookingType();
		$booking = $this->bookAsAdmin( $this->payload( $type, '10:00:00-11:00:00' ) );
		BookingType::query()->where( 'id', $type->id )->update( [ 'price' => 9999 ] );

		$edited = $this->editAsAdmin( $booking->id, $this->payload( $type, '10:00', [ 'name' => 'Renamed' ] ) );

		$this->assertSame( 'Renamed', $edited->name );
		$this->assertSame( 5000, $edited->amount );

		$other    = $this->createBookingType(
			[
				'price'          => 1000,
				'deposit_amount' => 100,
			]
		);
		$repriced = $this->editAsAdmin( $booking->id, $this->payload( $other, '10:00' ) );

		$this->assertSame( 1000, $repriced->amount );
		$this->assertSame( 0, $repriced->paid_amount );
	}

	public function test_missing_bookings_are_404s(): void {
		$type = $this->createBookingType();

		foreach ( [ 'cancel', 'delete' ] as $method ) {
			try {
				$this->service()->$method( 424242 );
				$this->fail( "$method did not throw." );
			} catch ( ModelNotFoundException $e ) {
				$this->assertSame( 404, $e->getCode() );
			}
		}

		$this->expectException( ModelNotFoundException::class );
		$this->editAsAdmin( 424242, $this->payload( $type, '10:00' ) );
	}

	public function test_cancelling_twice_is_a_conflict(): void {
		$booking = $this->bookAsAdmin( $this->payload( $this->createBookingType(), '10:00:00-11:00:00' ) );

		$this->service()->cancel( $booking->id );
		$this->assertSame( BookingStatus::CANCELLED, Booking::find( $booking->id )->status );

		$this->expectExceptionCode( 409 );
		$this->service()->cancel( $booking->id );
	}

	private function adminPayload( BookingType $type, string $startTime, array $overrides = [] ): array {
		return $this->payload( $type, $startTime, $overrides );
	}

	public function test_responses_embed_the_service_and_null_once_it_is_deleted(): void {
		$this->actAsAdmin();
		$type = $this->createBookingType();

		$created = $this->dispatch( 'POST', '/bookings', $this->adminPayload( $type, '10:00:00-11:00:00' ) );
		$this->assertSame( 201, $created->get_status() );
		$id = $created->get_data()['data']['id'];
		$this->assertSame( 'Consultation', $created->get_data()['data']['booking_type']['name'] );

		$updated = $this->dispatch( 'PUT', "/bookings/{$id}", $this->adminPayload( $type, '11:00:00-12:00:00' ) );
		$this->assertSame( 'Consultation', $updated->get_data()['data']['booking_type']['name'] );

		$paid = $this->dispatch( 'POST', "/bookings/{$id}/mark_paid" );
		$this->assertSame( 'Consultation', $paid->get_data()['data']['booking_type']['name'] );

		$this->assertSame( 'Consultation', $this->dispatch( 'GET', "/bookings/{$id}" )->get_data()['data']['booking_type']['name'] );
		$this->assertSame( 'Consultation', $this->dispatch( 'GET', '/bookings' )->get_data()['data']['results'][0]['booking_type']['name'] );

		global $wpdb;
		$wpdb->query( 'SET FOREIGN_KEY_CHECKS = 0' );
		$wpdb->delete( $wpdb->prefix . 'sb_booking_types', [ 'id' => $type->id ] );
		$wpdb->query( 'SET FOREIGN_KEY_CHECKS = 1' );

		$this->assertNull( $this->dispatch( 'GET', "/bookings/{$id}" )->get_data()['data']['booking_type'] );
	}

	public function test_a_taken_slot_carries_the_slot_unavailable_code(): void {
		$this->actAsAdmin();
		$type = $this->createBookingType();
		$this->dispatch( 'POST', '/bookings', $this->adminPayload( $type, '10:00:00-11:00:00' ) );

		$conflict = $this->dispatch( 'POST', '/bookings', $this->adminPayload( $type, '10:00:00-11:00:00' ) );

		$this->assertSame( 409, $conflict->get_status() );
		$this->assertSame( 'slot_unavailable', $conflict->get_data()['code'] );
		$this->assertSame( 'This time slot is already booked.', $conflict->get_data()['message'] );
	}

	public function test_a_time_no_longer_offered_is_422_with_the_code_for_admin_and_public(): void {
		$this->actAsAdmin();
		$type = $this->createBookingType();
		$this->setOption( 'availability', wp_json_encode( [ 'monday' => [] ] ) );

		$admin = $this->dispatch( 'POST', '/bookings', $this->adminPayload( $type, '10:00:00-11:00:00' ) );
		$this->assertSame( 422, $admin->get_status() );
		$this->assertSame( 'slot_unavailable', $admin->get_data()['code'] );

		$public = $this->dispatch( 'POST', '/bookings/book', $this->publicPayload( $type, '10:00:00-11:00:00', [ 'payment_method' => 'cash' ] ), $this->publicNonce() );
		$this->assertSame( 422, $public->get_status() );
		$this->assertSame( 'The selected time is no longer available.', $public->get_data()['message'] );
	}

	public function test_the_service_is_locked_after_a_completed_payment(): void {
		$this->actAsAdmin();
		$type  = $this->createBookingType();
		$other = $this->createBookingType(
			[
				'name'  => 'Other',
				'price' => 9000,
			]
		);
		$id    = $this->dispatch( 'POST', '/bookings', $this->adminPayload( $type, '10:00:00-11:00:00', [ 'payment_status' => 'paid' ] ) )->get_data()['data']['id'];

		$locked = $this->dispatch( 'PUT', "/bookings/{$id}", $this->adminPayload( $other, '10:00:00-11:00:00' ) );
		$this->assertSame( 422, $locked->get_status() );
		$this->assertSame( "The service can't be changed after a payment was received.", $locked->get_data()['message'] );
		$this->assertSame( 5000, Booking::find( $id )->amount );
		$this->assertSame( 2000, Booking::find( $id )->paid_amount );

		$same = $this->dispatch( 'PUT', "/bookings/{$id}", $this->adminPayload( $type, '12:00:00-13:00:00', [ 'name' => 'Renamed' ] ) );
		$this->assertSame( 200, $same->get_status() );

		$unpaid = $this->dispatch( 'POST', '/bookings', $this->adminPayload( $type, '15:00:00-16:00:00' ) )->get_data()['data']['id'];
		$moved  = $this->dispatch( 'PUT', "/bookings/{$unpaid}", $this->adminPayload( $other, '15:00:00-16:00:00' ) );
		$this->assertSame( 200, $moved->get_status() );
		$this->assertSame( 9000, Booking::find( $unpaid )->amount );
	}

	public function test_a_reschedule_to_a_time_the_business_does_not_offer_is_refused(): void {
		$this->actAsAdmin();
		$type = $this->createBookingType();
		$id   = $this->dispatch( 'POST', '/bookings', $this->adminPayload( $type, '10:00:00-11:00:00' ) )->get_data()['data']['id'];

		$late = $this->dispatch( 'PUT', "/bookings/{$id}", $this->adminPayload( $type, '21:00:00-22:00:00' ) );

		$this->assertSame( 409, $late->get_status() );
		$this->assertSame( 'slot_unavailable', $late->get_data()['code'] );
		$this->assertSame( $this->futureDate() . ' 10:00:00', Booking::find( $id )->start_local );

		$same = $this->dispatch( 'PUT', "/bookings/{$id}", $this->adminPayload( $type, '10:00:00-11:00:00', [ 'name' => 'Kept' ] ) );
		$this->assertSame( 200, $same->get_status() );
	}

	public function test_a_reschedule_onto_another_booking_is_a_slot_conflict(): void {
		$this->actAsAdmin();
		$type = $this->createBookingType();
		$this->dispatch( 'POST', '/bookings', $this->adminPayload( $type, '10:00:00-11:00:00' ) );
		$id = $this->dispatch( 'POST', '/bookings', $this->adminPayload( $type, '13:00:00-14:00:00' ) )->get_data()['data']['id'];

		$conflict = $this->dispatch( 'PUT', "/bookings/{$id}", $this->adminPayload( $type, '10:00:00-11:00:00' ) );

		$this->assertSame( 409, $conflict->get_status() );
		$this->assertSame( 'slot_unavailable', $conflict->get_data()['code'] );
		$this->assertSame( $this->futureDate() . ' 13:00:00', Booking::find( $id )->start_local );
	}

	public function test_changing_a_free_booking_to_a_paid_service_leaves_the_deposit_to_collect(): void {
		$free = $this->createBookingType(
			[
				'name'           => 'Free',
				'price'          => 0,
				'deposit_amount' => 0,
			]
		);
		$paid = $this->createBookingType( [ 'name' => 'Paid' ] );
		$booking = $this->bookAsAdmin( $this->payload( $free, '10:00' ) );
		$this->assertNull( $booking->payment_id );

		$payment = $this->editAsAdmin( $booking->id, $this->payload( $paid, '10:00' ) )->payment;

		$this->assertSame( $paid->deposit(), $payment->amount );
		$this->assertSame( PaymentMethod::CASH, $payment->method );
		$this->assertSame( PaymentStatus::PENDING, $payment->status );

		$this->service()->markPaid( $booking->id );
		$this->assertSame( $paid->deposit(), Booking::findOrFail( $booking->id )->paid_amount );
	}

	public function test_a_service_change_reprices_a_pending_deposit(): void {
		$this->actAsAdmin();
		$type  = $this->createBookingType();
		$other = $this->createBookingType(
			[
				'name'           => 'Other',
				'price'          => 9000,
				'deposit_type'   => 'fixed',
				'deposit_amount' => 3500,
			]
		);
		$id    = $this->dispatch( 'POST', '/bookings', $this->adminPayload( $type, '10:00:00-11:00:00' ) )->get_data()['data']['id'];
		$this->assertSame( 2000, Booking::find( $id )->payment->amount );

		$moved = $this->dispatch( 'PUT', "/bookings/{$id}", $this->adminPayload( $other, '10:00:00-11:00:00' ) );

		$this->assertSame( 200, $moved->get_status() );
		$this->assertSame( 9000, Booking::find( $id )->amount );
		$this->assertSame( 3500, Booking::find( $id )->payment->amount );
		$this->assertSame( 3500, $moved->get_data()['data']['payment']['amount'] );
	}
}
