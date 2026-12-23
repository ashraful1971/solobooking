<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Option;
use WP_REST_Request;

/**
 * Input that the bundled UI never sends, but other API clients may.
 */
class RequestInputTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->captureMail();
	}

	private function adminPayload( array $overrides = [] ): array {
		return array_merge(
			[
				'booking_type_id' => $this->createBookingType()->id,
				'name'            => 'Jane',
				'phone'           => '123456',
				'email'           => 'jane@example.com',
				'date'            => $this->futureDate(),
				'start_time'      => '10:00:00',
			],
			$overrides
		);
	}

	public function test_a_json_body_is_read_whatever_its_content_type(): void {
		$this->actAsAdmin();

		foreach ( [ 'text/plain', 'application/x-www-form-urlencoded' ] as $type ) {
			$request = new WP_REST_Request( 'POST', '/solo-booking/v1/options' );
			$request->set_header( 'Content-Type', $type );
			$request->set_query_params( [ 'bio' => 'From the query' ] );
			$request->set_body( (string) wp_json_encode( [ 'business_name' => $type ] ) );

			$this->assertSame( 200, rest_get_server()->dispatch( $request )->get_status() );
			$this->assertSame( $type, Option::get( 'business_name' ) );
			$this->assertNull( Option::get( 'bio' ) );
		}
	}

	public function test_an_email_address_is_stored_as_sent_or_refused(): void {
		$payload = $this->publicPayload(
			$this->createBookingType(),
			'10:00:00-11:00:00',
			[
				'payment_method' => PaymentMethod::CASH,
				'email'          => 'jo hn@example.com',
			]
		);
		$this->assertSame( 422, $this->dispatch( 'POST', '/bookings/book', $payload, $this->publicNonce() )->get_status() );

		$payload['email'] = 'john%ab@example.com';
		$this->assertSame( 201, $this->dispatch( 'POST', '/bookings/book', $payload, $this->publicNonce() )->get_status() );
		$this->assertSame( 'john%ab@example.com', Booking::query()->first()->email );
	}

	public function test_numbers_are_accepted_as_text(): void {
		$payload = $this->publicPayload(
			$this->createBookingType(),
			'10:00:00-11:00:00',
			[
				'payment_method' => PaymentMethod::CASH,
				'name'           => 12345,
			]
		);
		$this->assertSame( 201, $this->dispatch( 'POST', '/bookings/book', $payload, $this->publicNonce() )->get_status() );
		$this->assertSame( '12345', Booking::query()->first()->name );

		$this->actAsAdmin();
		$payload = $this->adminPayload(
			[
				'start_time'  => '14:00:00',
				'name'        => 42,
				'description' => 43,
			]
		);
		$this->assertSame( 201, $this->dispatch( 'POST', '/bookings', $payload )->get_status() );

		$payload = [
			'type'  => 'block',
			'date'  => $this->futureDate( 5 ),
			'title' => 2026,
		];
		$this->assertSame( 201, $this->dispatch( 'POST', '/schedule_exceptions', $payload )->get_status() );
	}

	public function test_null_notes_are_cleared_and_missing_notes_are_kept(): void {
		$this->actAsAdmin();
		$payload = $this->adminPayload( [ 'description' => 'Bring the plans' ] );
		$id      = $this->bookAsAdmin( $payload )->id;
		unset( $payload['description'] );

		$this->assertSame( 200, $this->dispatch( 'PUT', "/bookings/$id", $payload )->get_status() );
		$this->assertSame( 'Bring the plans', Booking::findOrFail( $id )->description );

		$payload['description'] = null;
		$this->assertSame( 200, $this->dispatch( 'PUT', "/bookings/$id", $payload )->get_status() );
		$this->assertSame( '', (string) Booking::findOrFail( $id )->description );
	}

	public function test_hours_preview_takes_single_values_and_refuses_blank_dates(): void {
		$this->actAsAdmin();
		$date = $this->futureDate();

		foreach ( [ '', 5, null ] as $deletes ) {
			$body = [
				'dates'   => $date,
				'deletes' => $deletes,
			];
			$this->assertSame( 200, $this->dispatch( 'POST', '/hours_preview', $body )->get_status() );
		}

		$this->assertSame( 422, $this->dispatch( 'POST', '/hours_preview', [ 'dates' => '' ] )->get_status() );
	}

	public function test_a_blank_month_is_refused(): void {
		$this->actAsAdmin();
		$query = [
			'booking_type_id' => $this->createBookingType()->id,
			'month'           => '',
		];

		$this->assertSame( 422, $this->dispatch( 'GET', '/admin/slots', $query )->get_status() );
	}
}
