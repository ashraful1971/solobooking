<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Services\Payment\PaymentReport;
use Techimium\SoloBooking\Core\Support\Csv;
use function Techimium\SoloBooking\app;

class PaymentsExportTest extends PaymentsTestCase {

	private function lines( array $export ): array {
		return array_map( 'str_getcsv', explode( "\r\n", trim( substr( $export['csv'], strlen( Csv::BOM ) ) ) ) );
	}

	public function test_export_has_every_matching_row_in_the_list_order(): void {
		for ( $i = 0; $i < 12; $i++ ) {
			$this->pay( array( 'method' => PaymentMethod::CASH, 'amount' => 1000 + $i ), array( 'name' => 'Client ' . $i ), $this->ago( $i / 10 ) );
		}
		$this->pay( array( 'method' => PaymentMethod::STRIPE ) );
		$query = array( 'method' => 'cash', 'sort' => 'amount', 'direction' => 'asc' );

		$list   = array();
		for ( $page = 1; $page <= 3; $page++ ) {
			$list = array_merge( $list, $this->get( '/payments', $query + array( 'per_page' => 5, 'page' => $page ) )['results'] );
		}
		$export = $this->get( '/payments/export', $query + array( 'per_page' => 5, 'page' => 2 ) );
		$lines  = $this->lines( $export );

		$this->assertMatchesRegularExpression( '/^solo-booking-payments-\d{4}-\d{2}-\d{2}\.csv$/', $export['filename'] );
		$this->assertSame( 'Reference', $lines[0][0] );
		$this->assertCount( 13, $lines );
		$this->assertSame( array_column( $list, 'reference' ), array_column( array_slice( $lines, 1 ), 0 ) );
		$this->assertSame( array( 'Cash', 'Deposit', 'Paid', 'USD', '10.00', '0.00', '10.00' ), array_slice( $lines[1], 6 ) );
	}

	public function test_export_walks_more_than_one_chunk_of_500(): void {
		global $wpdb;

		$now    = gmdate( 'Y-m-d H:i:s' );
		$values = implode( ',', array_fill( 0, 501, $wpdb->prepare( '(%d, %s, %s, %s, %s, %s)', 1000, PaymentMethod::CASH, PaymentStatus::COMPLETED, $now, $now, $now ) ) );
		$wpdb->query( "INSERT INTO {$wpdb->prefix}sb_payments (amount, method, status, paid_at, created_at, updated_at) VALUES {$values}" ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared

		$export = app( PaymentReport::class )->export( $this->filters(), $this->listing() );

		$this->assertSame( 501, $export['count'] );
		$this->assertCount( 502, array_unique( array_column( $this->lines( $export ), 0 ) ) );
	}

	public function test_cells_are_spreadsheet_safe_and_dates_business_local(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$this->pay( array( 'status' => PaymentStatus::REFUNDED, 'amount' => 4000, 'refunded_amount' => 4000, 'paid_at' => '2026-12-20 02:00:00' ), array( 'name' => '=HYPERLINK("x")' ), '2026-12-20 02:00:00' );

		$lines = $this->lines( $this->get( '/payments/export', array( 'from' => '2026-12-19', 'to' => '2026-12-19' ) ) );

		$this->assertSame( "'=HYPERLINK(\"x\")", $lines[1][2] );
		$this->assertSame( '2026-12-19', $lines[1][5] );
		$this->assertSame( array( 'Refunded', 'USD', '40.00', '40.00', '0.00' ), array_slice( $lines[1], 8 ) );
	}

	private function filters(): array {
		return array(
			'period' => null,
			'from'   => null,
			'to'     => null,
			'status' => '',
			'method' => '',
			'search' => '',
		);
	}

	private function listing(): array {
		return array(
			'page'      => 1,
			'per_page'  => 10,
			'sort'      => 'date',
			'direction' => 'desc',
		);
	}
}
