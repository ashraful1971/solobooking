<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;

class BookingExportTest extends IntegrationTestCase {

	private function makeBooking( array $overrides = [] ): Booking {
		$type = $this->createBookingType();

		return Booking::create(
			array_merge(
				[
					'booking_type_id' => $type->id,
					'name'            => 'Ada Lovelace',
					'phone'           => '555',
					'email'           => 'ada@example.com',
					'description'     => 'First visit',
					'amount'          => 4900,
					'paid_amount'     => 2000,
					'start_local'     => '2030-05-06 09:00:00',
					'end_local'       => '2030-05-06 10:00:00',
					'start_utc'       => '2030-05-06 07:00:00',
					'end_utc'         => '2030-05-06 08:00:00',
					'business_tz'     => 'Europe/Berlin',
					'status'          => BookingStatus::APPROVED,
				],
				$overrides
			)
		);
	}

	private function export( array $query = [] ): array {
		$this->actAsAdmin();
		$response = $this->dispatch( 'GET', '/bookings/export', $query );
		$this->assertSame( 200, $response->get_status() );

		$data = $response->get_data()['data'];
		$this->assertStringStartsWith( "\xEF\xBB\xBF", $data['csv'] );

		return [
			'filename' => $data['filename'],
			'lines'    => array_values( array_filter( explode( "\r\n", substr( $data['csv'], 3 ) ) ) ),
		];
	}

	public function test_visitors_cannot_export(): void {
		$this->makeBooking();
		wp_set_current_user( 0 );

		$response = $this->dispatch( 'GET', '/bookings/export' );

		$this->assertSame( 403, $response->get_status() );
		$this->assertStringNotContainsString( 'ada@example.com', (string) wp_json_encode( $response->get_data() ) );
	}

	public function test_it_exports_every_column_in_local_time_with_decimal_money(): void {
		$payment = Payment::create(
			[
				'amount' => 2000,
				'method' => PaymentMethod::STRIPE,
				'status' => PaymentStatus::COMPLETED,
			]
		);
		$booking = $this->makeBooking( [ 'payment_id' => $payment->id ] );

		$result = $this->export();

		$this->assertSame( 'solo-booking-bookings-' . gmdate( 'Y-m-d' ) . '.csv', $result['filename'] );
		$this->assertCount( 2, $result['lines'] );
		$this->assertCount( 17, str_getcsv( $result['lines'][0] ) );
		$row = str_getcsv( $result['lines'][1] );
		$this->assertSame(
			[ (string) $booking->id, 'Consultation', 'Ada Lovelace', 'ada@example.com', '555', '2030-05-06', '09:00', '10:00', 'Europe/Berlin', 'Confirmed', 'USD', '49.00', '20.00', 'stripe', 'completed', 'First visit' ],
			array_slice( $row, 0, 16 )
		);
	}

	public function test_it_honours_the_status_filter_and_search_like_the_list(): void {
		$this->makeBooking();
		$this->makeBooking(
			[
				'name'   => 'Grace Hopper',
				'email'  => 'grace@example.com',
				'status' => BookingStatus::PENDING,
			]
		);
		$this->makeBooking(
			[
				'name'   => 'Alan Turing',
				'email'  => 'alan@example.com',
				'status' => BookingStatus::PENDING,
			]
		);

		$this->assertCount( 4, $this->export()['lines'] );
		$this->assertCount( 4, $this->export( [ 'status' => 'all' ] )['lines'] );

		$pending = $this->export( [ 'status' => 'pending' ] )['lines'];
		$this->assertCount( 3, $pending );
		$this->assertStringNotContainsString( 'Ada', implode( '', $pending ) );

		$searched = $this->export(
			[
				'status' => 'pending',
				'search' => 'grace',
			]
		)['lines'];
		$this->assertCount( 2, $searched );
		$this->assertStringContainsString( 'Grace Hopper', $searched[1] );
	}

	public function test_a_formula_in_a_customer_name_is_neutralised(): void {
		$this->makeBooking( [ 'name' => '=HYPERLINK("http://x")' ] );

		$lines = $this->export()['lines'];

		$this->assertStringContainsString( '"\'=HYPERLINK(""http://x"")"', $lines[1] );
	}

	public function test_it_uses_the_list_filters_and_order_across_more_than_one_page(): void {
		$this->actAsAdmin();
		$other = $this->createBookingType( [ 'name' => 'Massage' ] );
		$type  = $this->createBookingType();
		for ( $i = 0; $i < 12; $i++ ) {
			$start = gmdate( 'Y-m-d H:i:s', time() + ( 100 + $i * 120 ) * 60 );
			$this->makeBooking(
				[
					'booking_type_id' => $i % 3 === 0 ? $other->id : $type->id,
					'name'            => "Client {$i}",
					'start_utc'       => $start,
					'end_utc'         => gmdate( 'Y-m-d H:i:s', strtotime( $start . ' UTC' ) + 3600 ),
					'start_local'     => $start,
					'end_local'       => gmdate( 'Y-m-d H:i:s', strtotime( $start . ' UTC' ) + 3600 ),
				]
			);
		}
		$this->makeBooking(
			[
				'name'            => 'Old',
				'booking_type_id' => $type->id,
				'start_utc'       => '2001-01-01 10:00:00',
				'end_utc'         => '2001-01-01 11:00:00',
			]
		);

		$query = [
			'view'            => 'upcoming',
			'booking_type_id' => $type->id,
			'search'          => 'client',
			'status'          => 'approved',
		];
		$list  = [];
		foreach ( [ 1, 2 ] as $page ) {
			$response = $this->dispatch(
				'GET',
				'/bookings',
				array_merge(
					$query,
					[
						'per_page' => 6,
						'page'     => $page,
					]
				)
			);
			foreach ( $response->get_data()['data']['results'] as $row ) {
				$list[] = $row['name'];
			}
		}

		$export = $this->export( $query );
		$names  = array_map( static fn ( string $line ) => str_getcsv( $line )[2], array_slice( $export['lines'], 1 ) );

		$this->assertCount( 8, $list );
		$this->assertSame( $list, $names );
		$data = $this->dispatch( 'GET', '/bookings/export', $query )->get_data()['data'];
		$this->assertSame( 8, $data['count'] );
	}

	public function test_invalid_filters_are_rejected(): void {
		$this->actAsAdmin();

		$this->assertSame( 422, $this->dispatch( 'GET', '/bookings/export', [ 'view' => 'later' ] )->get_status() );
		$this->assertSame( 422, $this->dispatch( 'GET', '/bookings/export', [ 'date' => '2030-13-01' ] )->get_status() );
	}
}
