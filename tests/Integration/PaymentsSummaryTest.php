<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Dashboard\DashboardService;
use function Techimium\SoloBooking\app;

class PaymentsSummaryTest extends PaymentsTestCase {

	public function test_received_is_net_of_refunds_and_ignores_unpaid(): void {
		$this->pay( array( 'amount' => 5000, 'refunded_amount' => 500 ) );
		$this->pay( array( 'amount' => 3000, 'method' => PaymentMethod::CASH ) );
		$this->pay( array( 'amount' => 4000, 'status' => PaymentStatus::REFUNDED, 'refunded_amount' => 4000 ) );
		$this->pay( array( 'amount' => 2000, 'status' => PaymentStatus::REJECTED ) );
		$this->pay( array( 'amount' => 1000, 'status' => PaymentStatus::PENDING, 'method' => PaymentMethod::CASH ) );

		$summary = $this->get( '/payments/summary' );

		$this->assertSame( array( 'amount' => 7500, 'count' => 2 ), $summary['received'] );
		$this->assertSame( array( 'amount' => 4500, 'count' => 1 ), $summary['methods']['stripe'] );
		$this->assertSame( array( 'amount' => 3000, 'count' => 1 ), $summary['methods']['cash'] );
		$this->assertSame( 7500, array_sum( array_column( $summary['chart']['buckets'], 'amount' ) ) );
	}

	public function test_chart_folds_thirty_days_into_fifteen_zero_filled_buckets(): void {
		$this->pay( array( 'amount' => 700 ), array(), $this->ago( 0.01 ) );
		$this->pay( array( 'amount' => 300 ), array(), $this->ago( 10 ) );

		$chart = $this->get( '/payments/summary' )['chart'];

		$this->assertSame( 2, $chart['step'] );
		$this->assertCount( 15, $chart['buckets'] );
		$this->assertSame( gmdate( 'Y-m-d', time() - 29 * DAY_IN_SECONDS ), $chart['buckets'][0]['start'] );
		$this->assertSame( gmdate( 'Y-m-d' ), end( $chart['buckets'] )['end'] );
		$this->assertSame( 1000, array_sum( array_column( $chart['buckets'], 'amount' ) ) );
		$this->assertContains( 0, array_column( $chart['buckets'], 'amount' ) );

		$week = $this->get( '/payments/summary', array( 'from' => gmdate( 'Y-m-d', time() - 4 * DAY_IN_SECONDS ), 'to' => gmdate( 'Y-m-d' ) ) )['chart'];
		$this->assertSame( array( 1, 5 ), array( $week['step'], count( $week['buckets'] ) ) );
	}

	public function test_chart_days_are_business_local(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$this->pay( array( 'amount' => 900, 'paid_at' => '2026-12-20 02:00:00' ), array(), '2026-12-20 02:00:00' );

		$chart = $this->get( '/payments/summary', array( 'from' => '2026-12-19', 'to' => '2026-12-20' ) )['chart'];

		$this->assertSame(
			array(
				array( 'start' => '2026-12-19', 'end' => '2026-12-19', 'amount' => 900 ),
				array( 'start' => '2026-12-20', 'end' => '2026-12-20', 'amount' => 0 ),
			),
			$chart['buckets']
		);
	}

	public function test_counts_ignore_the_list_filters_and_split_closed_from_pending(): void {
		$this->pay( array(), array( 'name' => 'Ana' ) );
		$this->pay( array( 'status' => PaymentStatus::PENDING, 'method' => PaymentMethod::CASH ) );
		$this->pay( array( 'status' => PaymentStatus::PENDING, 'method' => PaymentMethod::CASH ), array( 'status' => BookingStatus::CANCELLED ) );
		$this->pay( array( 'status' => PaymentStatus::REJECTED ) );

		$summary = $this->get( '/payments/summary', array( 'status' => 'completed', 'search' => 'ana' ) );

		$this->assertSame(
			array(
				'all'       => 4,
				'completed' => 1,
				'pending'   => 1,
				'refunded'  => 0,
				'rejected'  => 1,
				'closed'    => 1,
			),
			$summary['counts']
		);
	}

	public function test_cash_to_collect_is_pending_cash_on_live_upcoming_bookings(): void {
		$later = $this->pay( array( 'status' => PaymentStatus::PENDING, 'method' => PaymentMethod::CASH, 'amount' => 5000 ), array( 'name' => 'Later', 'start_utc' => gmdate( 'Y-m-d H:i:s', time() + 3 * DAY_IN_SECONDS ) ) );
		$soon  = $this->pay( array( 'status' => PaymentStatus::PENDING, 'method' => PaymentMethod::CASH, 'amount' => 3000 ), array( 'name' => 'Soon', 'start_utc' => gmdate( 'Y-m-d H:i:s', time() + HOUR_IN_SECONDS ) ) );
		$this->pay( array( 'status' => PaymentStatus::PENDING, 'method' => PaymentMethod::CASH, 'amount' => 2000 ), array( 'name' => 'Third', 'start_utc' => gmdate( 'Y-m-d H:i:s', time() + 5 * DAY_IN_SECONDS ) ) );
		$this->pay( array( 'status' => PaymentStatus::PENDING, 'method' => PaymentMethod::CASH ), array( 'start_utc' => gmdate( 'Y-m-d H:i:s', time() - 3 * HOUR_IN_SECONDS ) ) );
		$this->pay( array( 'status' => PaymentStatus::PENDING, 'method' => PaymentMethod::CASH ), array( 'status' => BookingStatus::CANCELLED ) );
		$this->pay( array( 'status' => PaymentStatus::PENDING, 'method' => PaymentMethod::STRIPE ), array( 'status' => BookingStatus::PENDING ) );

		$cash = $this->get( '/payments/summary' )['cash_to_collect'];

		$this->assertSame( 10000, $cash['amount'] );
		$this->assertSame( 3, $cash['count'] );
		$this->assertSame( array( $soon->id, $later->id ), array_column( $cash['items'], 'id' ) );
		$this->assertTrue( $cash['items'][0]['can_mark_paid'] );
	}

	public function test_nothing_recorded(): void {
		$summary = $this->get( '/payments/summary' );

		$this->assertFalse( $summary['has_any'] );
		$this->assertSame( array( 'amount' => 0, 'count' => 0 ), $summary['received'] );
		$this->assertSame( array( 0 ), array_values( array_unique( array_column( $summary['chart']['buckets'], 'amount' ) ) ) );
		$this->assertSame( array(), $summary['cash_to_collect']['items'] );

		$this->pay( array(), array(), $this->ago( 100 ) );
		$this->assertTrue( $this->get( '/payments/summary' )['has_any'] );
		$this->assertSame( 0, $this->get( '/payments/summary' )['counts']['all'] );
	}

	public function test_all_time_runs_from_the_first_payment_beyond_the_custom_cap(): void {
		$this->pay( array( 'amount' => 1000 ), array(), $this->ago( 500 ) );
		$this->pay( array( 'amount' => 2000 ) );

		$summary = $this->get( '/payments/summary', array( 'period' => 'all' ) );

		$this->assertSame( gmdate( 'Y-m-d', time() - 500 * DAY_IN_SECONDS ), $summary['period']['start'] );
		$this->assertSame( 501, $summary['period']['days'] );
		$this->assertSame( 3000, $summary['received']['amount'] );
		$this->assertLessThanOrEqual( 16, count( $summary['chart']['buckets'] ) );
		$this->assertSame( 2, $this->get( '/payments', array( 'period' => 'all' ) )['total'] );
		$this->get( '/payments/summary', array( 'from' => gmdate( 'Y-m-d', time() - 500 * DAY_IN_SECONDS ), 'to' => gmdate( 'Y-m-d' ) ), 422 );
	}

	public function test_matches_the_dashboard_figure(): void {
		$this->pay( array( 'amount' => 5000, 'refunded_amount' => 1200 ), array(), $this->ago( 2 ) );
		$this->pay( array( 'amount' => 2500, 'method' => PaymentMethod::CASH ), array(), $this->ago( 5 ) );
		$this->pay( array( 'amount' => 900 ), array(), $this->ago( 9 ) );
		$this->pay( array( 'amount' => 800, 'status' => PaymentStatus::REFUNDED, 'refunded_amount' => 800 ), array(), $this->ago( 1 ) );

		$payments  = $this->get( '/payments/summary', array( 'period' => 'last_7_days' ) )['received']['amount'];
		$dashboard = app( DashboardService::class )->statistics( 'last_7_days', null, null )['totals']['received'];

		$this->assertSame( 6300, $payments );
		$this->assertSame( $dashboard, $payments );
	}

	public function test_can_mark_paid_matches_the_mark_paid_endpoint(): void {
		foreach ( array( PaymentStatus::PENDING, PaymentStatus::COMPLETED, PaymentStatus::REJECTED, PaymentStatus::REFUNDED ) as $status ) {
			foreach ( array( PaymentMethod::CASH, PaymentMethod::STRIPE ) as $method ) {
				foreach ( array( BookingStatus::APPROVED, BookingStatus::PENDING, BookingStatus::CANCELLED, BookingStatus::EXPIRED, BookingStatus::REJECTED ) as $bookingStatus ) {
					$payment = $this->pay( array( 'status' => $status, 'method' => $method ), array( 'status' => $bookingStatus ) );
					$row     = $this->get( '/payments', array( 'search' => 'P-' . $payment->id ) )['results'][0];
					$booking = Booking::query()->where( 'payment_id', $payment->id )->first();

					$code = $this->dispatch( 'POST', '/bookings/' . $booking->id . '/mark_paid' )->get_status();

					$this->assertContains( $code, array( 200, 422 ), "$status/$method/$bookingStatus" );
					$this->assertSame( 200 === $code, $row['can_mark_paid'], "$status/$method/$bookingStatus" );
				}
			}
		}
	}
}
