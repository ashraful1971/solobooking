<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Models\Booking;

class PublicBookingResponseTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->captureMail();
	}

	private function book( array $payload ): array {
		$response = $this->dispatch( 'POST', '/bookings/book', $payload, $this->publicNonce() );
		$this->assertSame( 201, $response->get_status() );

		return $response->get_data()['data'];
	}

	public function test_a_cash_booking_returns_its_status_token_and_utc_bounds(): void {
		$type = $this->createBookingType( [ 'duration' => 60 ] );
		$data = $this->book( $this->publicPayload( $type, '10:00:00-11:00:00', [ 'payment_method' => PaymentMethod::CASH ] ) );

		$this->assertSame( BookingStatus::APPROVED, $data['status'] );
		$this->assertNull( $data['client_secret'] );
		$this->assertSame( $this->futureDate() . 'T10:00:00Z', $data['start_utc'] );
		$this->assertSame( $this->futureDate() . 'T11:00:00Z', $data['end_utc'] );
		$this->assertSame( 200, $this->dispatch( 'GET', '/manage/' . $data['manage_token'] )->get_status() );
	}

	public function test_the_returned_token_equals_the_emailed_manage_link(): void {
		$type = $this->createBookingType(
			[
				'price'          => 0,
				'deposit_amount' => 0,
			]
		);
		$data = $this->book( $this->publicPayload( $type, '10:00:00-11:00:00' ) );

		$mail = $this->mailTo( 'jane@example.com' );
		$this->assertNotEmpty( $mail );
		$this->assertStringContainsString( 'sb_manage=' . $data['manage_token'], $mail[0]['message'] );
	}

	public function test_the_visitor_message_is_saved_with_the_booking(): void {
		$type = $this->createBookingType(
			[
				'price'          => 0,
				'deposit_amount' => 0,
			]
		);
		$data = $this->book( $this->publicPayload( $type, '10:00:00-11:00:00', [ 'description' => ' Gate code 4512 <b>please</b> ' ] ) );

		$this->assertSame( 'Gate code 4512 please', Booking::find( (int) $data['booking_id'] )->description );
	}

	public function test_a_message_over_2000_characters_is_refused(): void {
		$type     = $this->createBookingType(
			[
				'price'          => 0,
				'deposit_amount' => 0,
			]
		);
		$response = $this->dispatch( 'POST', '/bookings/book', $this->publicPayload( $type, '10:00:00-11:00:00', [ 'description' => str_repeat( 'a', 2001 ) ] ), $this->publicNonce() );

		$this->assertSame( 422, $response->get_status() );
		$this->assertStringContainsString( 'Message', $response->get_data()['message'] );
	}

	public function test_a_card_booking_is_pending_with_a_client_secret(): void {
		$this->setOption( 'stripe_publishable_key', 'pk_test_x' );
		$this->setOption( 'stripe_secret_key', 'sk_test_x' );
		$this->setOption( 'stripe_webhook_secret', 'whsec_x' );
		$this->fakeStripe(
			static fn () => [
				[
					'id'            => 'pi_1',
					'client_secret' => 'pi_1_secret',
				],
				200,
			]
		);
		$type = $this->createBookingType();
		$data = $this->book( $this->publicPayload( $type, '10:00:00-11:00:00', [ 'payment_method' => PaymentMethod::STRIPE ] ) );

		$this->assertSame( BookingStatus::PENDING, $data['status'] );
		$this->assertSame( 'pi_1_secret', $data['client_secret'] );
		$this->assertNotEmpty( $data['manage_token'] );
	}

	public function test_a_conflict_returns_no_token(): void {
		$type    = $this->createBookingType(
			[
				'price'          => 0,
				'deposit_amount' => 0,
			]
		);
		$payload = $this->publicPayload( $type, '10:00:00-11:00:00' );
		$this->book( $payload );

		$response = $this->dispatch( 'POST', '/bookings/book', array_merge( $payload, [ 'email' => 'other@example.com' ] ), $this->publicNonce() );

		$this->assertSame( 409, $response->get_status() );
		$this->assertArrayNotHasKey( 'manage_token', (array) ( $response->get_data()['data'] ?? [] ) );
	}

	public function test_utc_bounds_follow_the_stored_booking_on_a_fall_back_day(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$year = (int) gmdate( 'Y' ) + 1;
		$day  = gmdate( 'Y-m-d', strtotime( "first sunday of november {$year}" ) );
		$this->setOption( 'max_advance', '366' );
		$type = $this->createBookingType(
			[
				'price'          => 0,
				'deposit_amount' => 0,
				'duration'       => 60,
			]
		);

		$response = $this->dispatch( 'POST', '/bookings/book', $this->publicPayload( $type, '10:00:00-11:00:00', [ 'date' => $day ] ), $this->publicNonce() );
		if ( $response->get_status() !== 201 ) {
			$this->markTestSkipped( 'The fall-back date is outside the booking window on this site.' );
		}
		$data    = $response->get_data()['data'];
		$booking = Booking::findOrFail( $data['booking_id'] );

		$this->assertSame( str_replace( ' ', 'T', $booking->start_utc ) . 'Z', $data['start_utc'] );
		$this->assertSame( $day . 'T15:00:00Z', $data['start_utc'] );
		$this->assertSame( $day . 'T16:00:00Z', $data['end_utc'] );
	}

	public function test_admin_list_and_detail_never_expose_a_manage_token(): void {
		$type = $this->createBookingType(
			[
				'price'          => 0,
				'deposit_amount' => 0,
			]
		);
		$data = $this->book( $this->publicPayload( $type, '10:00:00-11:00:00' ) );
		$this->actAsAdmin();

		foreach ( [ '/bookings', '/bookings/' . $data['booking_id'] ] as $route ) {
			$response = $this->dispatch( 'GET', $route );
			$this->assertSame( 200, $response->get_status(), $route );
			$json = (string) wp_json_encode( $response->get_data() );
			$this->assertStringNotContainsString( $data['manage_token'], $json, $route );
			$this->assertStringNotContainsString( 'manage_token', $json, $route );
			$this->assertStringNotContainsString( 'manage_seed', $json, $route );
		}
	}

	public function test_the_slot_that_ends_at_midnight_can_be_booked(): void {
		$day   = $this->futureDate();
		$hours = [];
		foreach ( [ 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ] as $name ) {
			$hours[ $name ] = [
				[
					'start' => '22:00:00',
					'end'   => '23:59:59',
				],
			];
		}
		$this->setOption( 'availability', (string) wp_json_encode( $hours ) );
		$type = $this->createBookingType(
			[
				'duration'       => 30,
				'price'          => 0,
				'deposit_amount' => 0,
			]
		);

		$slots = $this->dispatch(
			'GET',
			'/bookings/slots',
			[
				'type'  => $type->id,
				'month' => (int) substr( $day, 5, 2 ),
				'year'  => (int) substr( $day, 0, 4 ),
			]
		)->get_data()['data'];
		$this->assertContains( '23:30:00-00:00:00', (array) ( $slots[ $day ] ?? [] ) );

		$data = $this->book( $this->publicPayload( $type, '23:30:00-00:00:00' ) );
		$next = gmdate( 'Y-m-d', (int) strtotime( $day . ' +1 day' ) );
		$this->assertSame( $day . 'T23:30:00Z', $data['start_utc'] );
		$this->assertSame( $next . 'T00:00:00Z', $data['end_utc'] );
	}
}
