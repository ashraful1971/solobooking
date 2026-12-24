<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Models\Booking;

class ClientsExportTest extends IntegrationTestCase {

	private function booking( string $email, string $start, array $overrides = [] ): Booking {
		$end = gmdate( 'Y-m-d H:i:s', strtotime( $start . ' UTC' ) + 3600 );

		return $this->storeBooking(
			array_merge(
				[
					'booking_type_id' => $this->createBookingType()->id,
					'name'            => 'Ana',
					'phone'           => '555',
					'email'           => $email,
					'start_local'     => $start,
					'end_local'       => $end,
					'start_utc'       => $start,
					'end_utc'         => $end,
					'business_tz'     => 'UTC',
					'amount'          => 5000,
					'paid_amount'     => 0,
					'status'          => BookingStatus::APPROVED,
				],
				$overrides
			)
		);
	}

	private function past( int $days ): string {
		return gmdate( 'Y-m-d', strtotime( "-$days days" ) ) . ' 10:00:00';
	}

	/** @return array{filename:string, count:int, lines:string[]} */
	private function export( array $query = [] ): array {
		$this->actAsAdmin();
		$response = $this->dispatch( 'GET', '/clients/export', $query );
		$this->assertSame( 200, $response->get_status() );

		$data = $response->get_data()['data'];
		$this->assertStringStartsWith( "\xEF\xBB\xBF", $data['csv'] );
		$this->assertStringEndsWith( "\r\n", $data['csv'] );

		return [
			'filename' => $data['filename'],
			'count'    => $data['count'],
			'lines'    => explode( "\r\n", rtrim( substr( $data['csv'], 3 ), "\r\n" ) ),
		];
	}

	private function listEmails( array $query ): array {
		$this->actAsAdmin();
		$data = $this->dispatch( 'GET', '/clients', $query + [ 'per_page' => 100 ] )->get_data()['data'];

		return array_map( static fn( $row ) => $row['email'], $data['results'] );
	}

	public function test_header_filename_and_currency(): void {
		$this->setOption( 'currency', 'EUR' );
		$this->booking( 'ana@example.com', $this->past( 1 ) );

		$export = $this->export();

		$this->assertSame( '"Client","Email","Phone","Bookings","Last booking","Next booking","Total paid (EUR)"', $export['lines'][0] );
		$this->assertSame( 'solo-booking-clients-' . gmdate( 'Y-m-d' ) . '.csv', $export['filename'] );
		$this->assertSame( 1, $export['count'] );
	}

	public function test_money_and_dates(): void {
		$next = gmdate( 'Y-m-d', strtotime( '+3 days' ) ) . ' 09:30:00';
		$this->booking( 'ana@example.com', $this->past( 2 ), [ 'paid_amount' => 12050 ] );
		$this->booking( 'ana@example.com', $next );

		$line = $this->export()['lines'][1];

		$this->assertSame(
			sprintf( '"Ana","ana@example.com","555","2","%s","%s","120.50"', substr( $this->past( 2 ), 0, 16 ), substr( $next, 0, 16 ) ),
			$line
		);
	}

	public function test_exports_the_full_match_across_pages_in_list_order(): void {
		for ( $i = 1; $i <= 12; $i++ ) {
			$email = sprintf( 'c%02d@example.com', $i );
			$this->booking(
				$email,
				$this->past( $i ),
				[
					'name'        => sprintf( 'C%02d', $i ),
					'paid_amount' => $i * 100,
				]
			);
			if ( $i <= 5 ) {
				$this->booking( $email, $this->past( 20 + $i ), [ 'name' => sprintf( 'C%02d', $i ) ] );
			}
		}

		$query  = [
			'filter'    => 'returning',
			'sort'      => 'paid',
			'direction' => 'desc',
		];
		$export = $this->export( $query );
		$emails = array_map( static fn( $line ) => str_getcsv( $line )[1], array_slice( $export['lines'], 1 ) );

		$this->assertSame( 5, $export['count'] );
		$this->assertSame( $this->listEmails( $query ), $emails );
		$this->assertSame( 'c05@example.com', $emails[0] );

		$search = $this->export(
			[
				'search' => 'c1',
				'sort'   => 'name',
			]
		);
		$this->assertSame( [ 'c10@example.com', 'c11@example.com', 'c12@example.com' ], array_map( static fn( $line ) => str_getcsv( $line )[1], array_slice( $search['lines'], 1 ) ) );
	}

	public function test_formula_cells_are_neutralised(): void {
		$this->booking(
			'x@example.com',
			$this->past( 1 ),
			[
				'name'  => '=HYPERLINK("http://x")',
				'phone' => '+1 555 0100',
			]
		);
		$this->booking(
			'y@example.com',
			$this->past( 2 ),
			[
				'name'  => '@SUM(A1)',
				'phone' => "\t-1",
			]
		);

		$lines = $this->export()['lines'];
		sort( $lines );

		$this->assertStringStartsWith( '"\'=HYPERLINK(""http://x"")","x@example.com","\'+1 555 0100"', $lines[0] );
		$this->assertStringStartsWith( '"\'@SUM(A1)","y@example.com","\'' . "\t-1" . '"', $lines[1] );
	}

	public function test_empty_match_yields_the_header_only_and_expired_is_excluded(): void {
		$this->booking( 'ghost@example.com', $this->past( 1 ), [ 'status' => BookingStatus::EXPIRED ] );

		$export = $this->export();

		$this->assertCount( 1, $export['lines'] );
		$this->assertSame( 0, $export['count'] );
	}
}
