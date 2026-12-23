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
		$this->pay(
			[
				'amount'          => 5000,
				'refunded_amount' => 500,
			]
		);
		$this->pay(
			[
				'amount' => 3000,
				'method' => PaymentMethod::CASH,
			]
		);
		$this->pay(
			[
				'amount'          => 4000,
				'status'          => PaymentStatus::REFUNDED,
				'refunded_amount' => 4000,
			]
		);
		$this->pay(
			[
				'amount' => 2000,
				'status' => PaymentStatus::REJECTED,
			]
		);
		$this->pay(
			[
				'amount' => 1000,
				'status' => PaymentStatus::PENDING,
				'method' => PaymentMethod::CASH,
			]
		);

		$summary = $this->get( '/payments/summary' );

		$this->assertSame(
			[
				'amount' => 7500,
				'count'  => 2,
			],
			$summary['received']
		);
		$this->assertSame(
			[
				'amount' => 4500,
				'count'  => 1,
			],
			$summary['methods']['stripe']
		);
		$this->assertSame(
			[
				'amount' => 3000,
				'count'  => 1,
			],
			$summary['methods']['cash']
		);
		$this->assertSame( 7500, array_sum( array_column( $summary['chart']['buckets'], 'amount' ) ) );
	}

	public function test_chart_folds_thirty_days_into_fifteen_zero_filled_buckets(): void {
		$this->pay( [ 'amount' => 700 ], [], $this->ago( 0.01 ) );
		$this->pay( [ 'amount' => 300 ], [], $this->ago( 10 ) );

		$chart = $this->get( '/payments/summary' )['chart'];

		$this->assertSame( 2, $chart['step'] );
		$this->assertCount( 15, $chart['buckets'] );
		$this->assertSame( gmdate( 'Y-m-d', time() - 29 * DAY_IN_SECONDS ), $chart['buckets'][0]['start'] );
		$this->assertSame( gmdate( 'Y-m-d' ), end( $chart['buckets'] )['end'] );
		$this->assertSame( 1000, array_sum( array_column( $chart['buckets'], 'amount' ) ) );
		$this->assertContains( 0, array_column( $chart['buckets'], 'amount' ) );

		$week = $this->get(
			'/payments/summary',
			[
				'from' => gmdate( 'Y-m-d', time() - 4 * DAY_IN_SECONDS ),
				'to'   => gmdate( 'Y-m-d' ),
			]
		)['chart'];
		$this->assertSame( [ 1, 5 ], [ $week['step'], count( $week['buckets'] ) ] );
	}

	public function test_chart_days_are_business_local(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$this->pay(
			[
				'amount'  => 900,
				'paid_at' => '2026-12-20 02:00:00',
			],
			[],
			'2026-12-20 02:00:00'
		);

		$chart = $this->get(
			'/payments/summary',
			[
				'from' => '2026-12-19',
				'to'   => '2026-12-20',
			]
		)['chart'];

		$this->assertSame(
			[
				[
					'start'  => '2026-12-19',
					'end'    => '2026-12-19',
					'amount' => 900,
				],
				[
					'start'  => '2026-12-20',
					'end'    => '2026-12-20',
					'amount' => 0,
				],
			],
			$chart['buckets']
		);
	}

	public function test_counts_ignore_the_list_filters_and_split_closed_from_pending(): void {
		$this->pay( [], [ 'name' => 'Ana' ] );
		$this->pay(
			[
				'status' => PaymentStatus::PENDING,
				'method' => PaymentMethod::CASH,
			]
		);
		$this->pay(
			[
				'status' => PaymentStatus::PENDING,
				'method' => PaymentMethod::CASH,
			],
			[ 'status' => BookingStatus::CANCELLED ]
		);
		$this->pay( [ 'status' => PaymentStatus::REJECTED ] );

		$summary = $this->get(
			'/payments/summary',
			[
				'status' => 'completed',
				'search' => 'ana',
			]
		);

		$this->assertSame(
			[
				'all'       => 4,
				'completed' => 1,
				'pending'   => 1,
				'refunded'  => 0,
				'rejected'  => 1,
				'closed'    => 1,
			],
			$summary['counts']
		);
	}

	public function test_cash_to_collect_is_pending_cash_on_live_upcoming_bookings(): void {
		$later = $this->pay(
			[
				'status' => PaymentStatus::PENDING,
				'method' => PaymentMethod::CASH,
				'amount' => 5000,
			],
			[
				'name'      => 'Later',
				'start_utc' => gmdate( 'Y-m-d H:i:s', time() + 3 * DAY_IN_SECONDS ),
			]
		);
		$soon  = $this->pay(
			[
				'status' => PaymentStatus::PENDING,
				'method' => PaymentMethod::CASH,
				'amount' => 3000,
			],
			[
				'name'      => 'Soon',
				'start_utc' => gmdate( 'Y-m-d H:i:s', time() + HOUR_IN_SECONDS ),
			]
		);
		$this->pay(
			[
				'status' => PaymentStatus::PENDING,
				'method' => PaymentMethod::CASH,
				'amount' => 2000,
			],
			[
				'name'      => 'Third',
				'start_utc' => gmdate( 'Y-m-d H:i:s', time() + 5 * DAY_IN_SECONDS ),
			]
		);
		$this->pay(
			[
				'status' => PaymentStatus::PENDING,
				'method' => PaymentMethod::CASH,
			],
			[ 'start_utc' => gmdate( 'Y-m-d H:i:s', time() - 3 * HOUR_IN_SECONDS ) ]
		);
		$this->pay(
			[
				'status' => PaymentStatus::PENDING,
				'method' => PaymentMethod::CASH,
			],
			[ 'status' => BookingStatus::CANCELLED ]
		);
		$this->pay(
			[
				'status' => PaymentStatus::PENDING,
				'method' => PaymentMethod::STRIPE,
			],
			[ 'status' => BookingStatus::PENDING ]
		);

		$cash = $this->get( '/payments/summary' )['cash_to_collect'];

		$this->assertSame( 10000, $cash['amount'] );
		$this->assertSame( 3, $cash['count'] );
		$this->assertSame( [ $soon->id, $later->id ], array_column( $cash['items'], 'id' ) );
		$this->assertTrue( $cash['items'][0]['can_mark_paid'] );
	}

	public function test_nothing_recorded(): void {
		$summary = $this->get( '/payments/summary' );

		$this->assertFalse( $summary['has_any'] );
		$this->assertSame(
			[
				'amount' => 0,
				'count'  => 0,
			],
			$summary['received']
		);
		$this->assertSame( [ 0 ], array_values( array_unique( array_column( $summary['chart']['buckets'], 'amount' ) ) ) );
		$this->assertSame( [], $summary['cash_to_collect']['items'] );

		$this->pay( [], [], $this->ago( 100 ) );
		$this->assertTrue( $this->get( '/payments/summary' )['has_any'] );
		$this->assertSame( 0, $this->get( '/payments/summary' )['counts']['all'] );
	}

	public function test_all_time_runs_from_the_first_payment_beyond_the_custom_cap(): void {
		$this->pay( [ 'amount' => 1000 ], [], $this->ago( 500 ) );
		$this->pay( [ 'amount' => 2000 ] );

		$summary = $this->get( '/payments/summary', [ 'period' => 'all' ] );

		$this->assertSame( gmdate( 'Y-m-d', time() - 500 * DAY_IN_SECONDS ), $summary['period']['start'] );
		$this->assertSame( 501, $summary['period']['days'] );
		$this->assertSame( 3000, $summary['received']['amount'] );
		$this->assertLessThanOrEqual( 16, count( $summary['chart']['buckets'] ) );
		$this->assertSame( 2, $this->get( '/payments', [ 'period' => 'all' ] )['total'] );
		$this->get(
			'/payments/summary',
			[
				'from' => gmdate( 'Y-m-d', time() - 500 * DAY_IN_SECONDS ),
				'to'   => gmdate( 'Y-m-d' ),
			],
			422
		);
	}

	public function test_matches_the_dashboard_figure(): void {
		$this->pay(
			[
				'amount'          => 5000,
				'refunded_amount' => 1200,
			],
			[],
			$this->ago( 2 )
		);
		$this->pay(
			[
				'amount' => 2500,
				'method' => PaymentMethod::CASH,
			],
			[],
			$this->ago( 5 )
		);
		$this->pay( [ 'amount' => 900 ], [], $this->ago( 9 ) );
		$this->pay(
			[
				'amount'          => 800,
				'status'          => PaymentStatus::REFUNDED,
				'refunded_amount' => 800,
			],
			[],
			$this->ago( 1 )
		);

		$payments  = $this->get( '/payments/summary', [ 'period' => 'last_7_days' ] )['received']['amount'];
		$dashboard = app( DashboardService::class )->statistics( 'last_7_days', null, null )['totals']['received'];

		$this->assertSame( 6300, $payments );
		$this->assertSame( $dashboard, $payments );
	}

	public function test_can_mark_paid_matches_the_mark_paid_endpoint(): void {
		foreach ( [ PaymentStatus::PENDING, PaymentStatus::COMPLETED, PaymentStatus::REJECTED, PaymentStatus::REFUNDED ] as $status ) {
			foreach ( [ PaymentMethod::CASH, PaymentMethod::STRIPE ] as $method ) {
				foreach ( [ BookingStatus::APPROVED, BookingStatus::PENDING, BookingStatus::CANCELLED, BookingStatus::EXPIRED, BookingStatus::REJECTED ] as $bookingStatus ) {
					$payment = $this->pay(
						[
							'status' => $status,
							'method' => $method,
						],
						[ 'status' => $bookingStatus ]
					);
					$row     = $this->get( '/payments', [ 'search' => 'P-' . $payment->id ] )['results'][0];
					$booking = Booking::query()->where( 'payment_id', $payment->id )->first();

					$code = $this->dispatch( 'POST', '/bookings/' . $booking->id . '/mark_paid' )->get_status();

					$this->assertContains( $code, [ 200, 422 ], "$status/$method/$bookingStatus" );
					$this->assertSame( 200 === $code, $row['can_mark_paid'], "$status/$method/$bookingStatus" );
				}
			}
		}
	}
}
