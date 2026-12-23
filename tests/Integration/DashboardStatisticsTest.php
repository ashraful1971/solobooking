<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Dashboard\DashboardService;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use function Techimium\SoloBooking\app;

class DashboardStatisticsTest extends DashboardTestCase {

	private function stats( ?string $range = null, ?string $from = null, ?string $to = null ): array {
		return app( DashboardService::class )->statistics( $range, $from, $to, $this->now() );
	}

	private function created( string $at, array $overrides = [] ): void {
		$booking = $this->bookingAt( '2026-12-30 10:00:00', '2026-12-30 11:00:00', $overrides );
		$this->setTimestamp( 'sb_bookings', $booking->id, 'created_at', $at );
	}

	/** A booking made before every period in these tests, so only its payment counts. */
	private function paidBooking(): Booking {
		$booking = $this->bookingAt( '2026-12-30 10:00:00', '2026-12-30 11:00:00' );
		$this->setTimestamp( 'sb_bookings', $booking->id, 'created_at', '2020-01-01 00:00:00' );

		return $booking;
	}

	/** Completed at $at (or $receipt['paid_at']), last touched at $at. */
	private function received( int $amount, string $at, array $receipt = [] ): void {
		$payment = $this->storePayment(
			$this->paidBooking(),
			[
				'amount'          => $amount,
				'method'          => PaymentMethod::STRIPE,
				'status'          => PaymentStatus::COMPLETED,
				'paid_at'         => $receipt['paid_at'] ?? $at,
				'refunded_amount' => $receipt['refunded_amount'] ?? 0,
			]
		);
		$this->setTimestamp( 'sb_payments', $payment->id, 'updated_at', $at );
	}

	public function test_default_is_seven_zero_filled_days_oldest_first(): void {
		$this->created( '2026-12-16 08:00:00' );
		$this->received( 300, '2026-12-15 12:00:00' );

		$stats = $this->stats();

		$this->assertSame( 'last_7_days', $stats['period']['range'] );
		$this->assertSame( [ '2026-12-10', '2026-12-16', 7 ], [ $stats['period']['start'], $stats['period']['end'], $stats['period']['days'] ] );
		$this->assertCount( 7, $stats['days'] );
		$this->assertSame(
			[
				'date'     => '2026-12-10',
				'bookings' => 0,
				'received' => 0,
			],
			$stats['days'][0]
		);
		$this->assertSame( 1, $stats['days'][6]['bookings'] );
		$this->assertSame( 300, $stats['days'][5]['received'] );
		$this->assertSame(
			[
				'bookings' => 1,
				'received' => 300,
			],
			$stats['totals']
		);
	}

	public function test_received_is_money_kept_in_the_period(): void {
		$this->received( 2000, '2026-12-16 09:00:00' );
		$this->received( 700, '2026-12-13 09:00:00' );
		$this->received( 5000, '2026-12-06 09:00:00' );
		$this->payment( $this->paidBooking(), PaymentMethod::STRIPE, PaymentStatus::PENDING, 900 );
		$this->payment( $this->paidBooking(), PaymentMethod::STRIPE, PaymentStatus::REFUNDED, 900 );

		$week  = $this->stats();
		$month = $this->stats( 'last_30_days' );

		$this->assertSame( 2700, $week['totals']['received'] );
		$this->assertSame( array_sum( array_column( $week['days'], 'received' ) ), $week['totals']['received'] );
		$this->assertSame( 7700, $month['totals']['received'] );
	}

	public function test_partial_refunds_are_netted_and_paid_at_wins(): void {
		$this->received( 2000, '2026-12-16 09:00:00', [ 'refunded_amount' => 500 ] );
		$this->received( 1000, '2026-12-16 09:00:00', [ 'paid_at' => '2026-12-12 10:00:00' ] );

		$days = array_column( $this->stats()['days'], 'received', 'date' );

		$this->assertSame( 1500, $days['2026-12-16'] );
		$this->assertSame( 1000, $days['2026-12-12'] );
	}

	public function test_a_refund_after_the_period_still_counts_on_the_completion_day(): void {
		$this->received(
			2000,
			'2026-12-20 09:00:00',
			[
				'paid_at'         => '2026-12-16 09:00:00',
				'refunded_amount' => 500,
			]
		);

		$this->assertSame( 1500, $this->stats()['totals']['received'] );
	}

	public function test_bookings_count_on_the_creation_day_and_expired_checkouts_do_not(): void {
		$this->created( '2026-12-15 10:00:00' );
		$this->created( '2026-12-15 11:00:00', [ 'status' => BookingStatus::CANCELLED ] );
		$this->created( '2026-12-15 12:00:00', [ 'status' => BookingStatus::EXPIRED ] );
		$this->created( '2026-12-02 12:00:00' );

		$stats = $this->stats();

		$this->assertSame( 2, $stats['days'][5]['bookings'] );
		$this->assertSame( 2, $stats['totals']['bookings'] );
	}

	public function test_presets(): void {
		$this->assertSame( [ '2026-12-01', '2026-12-16' ], $this->bounds( $this->stats( 'this_month' ) ) );
		$this->assertSame( [ '2026-11-01', '2026-11-30' ], $this->bounds( $this->stats( 'last_month' ) ) );
		$this->assertSame( [ '2026-11-17', '2026-12-16' ], $this->bounds( $this->stats( 'last_30_days' ) ) );
		$this->assertSame( 'last_month', $this->stats( 'last_month' )['period']['range'] );
	}

	public function test_custom_range(): void {
		$stats = $this->stats( 'custom', '2026-12-01', '2026-12-03' );

		$this->assertSame( 'custom', $stats['period']['range'] );
		$this->assertSame( 3, $stats['period']['days'] );
		$this->assertSame( 'custom', $this->stats( null, '2026-12-01', '2026-12-03' )['period']['range'] );
	}

	/** @dataProvider invalidInput */
	public function test_invalid_input_is_a_validation_error( ?string $range, ?string $from, ?string $to ): void {
		$this->expectException( ValidationException::class );

		$this->stats( $range, $from, $to );
	}

	public function invalidInput(): array {
		return [
			'unknown range'  => [ 'yesterday', null, null ],
			'missing dates'  => [ 'custom', null, null ],
			'malformed'      => [ 'custom', '2026-13-01', '2026-12-02' ],
			'reversed'       => [ 'custom', '2026-12-05', '2026-12-01' ],
			'too long'       => [ 'custom', '2025-01-01', '2026-12-01' ],
			'ends in future' => [ 'custom', '2026-12-10', '2026-12-17' ],
		];
	}

	public function test_a_dst_period_uses_local_days(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$this->created( '2026-03-09 03:30:00' );
		$now   = $this->now( '2026-03-09 12:00:00' );
		$stats = app( DashboardService::class )->statistics( 'custom', '2026-03-07', '2026-03-09', $now );

		$this->assertSame( [ 0, 1, 0 ], array_column( $stats['days'], 'bookings' ) );
	}

	public function test_endpoint_returns_422_for_bad_input_and_data_for_admins(): void {
		$this->actAsAdmin();

		$this->assertSame( 422, $this->dispatch( 'GET', '/dashboard/statistics', [ 'range' => 'nope' ] )->get_status() );
		$ok = $this->dispatch( 'GET', '/dashboard/statistics', [ 'range' => 'last_30_days' ] );
		$this->assertSame( 200, $ok->get_status() );
		$this->assertCount( 30, $ok->get_data()['data']['days'] );
	}

	private function bounds( array $stats ): array {
		return [ $stats['period']['start'], $stats['period']['end'] ];
	}
}
