<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentPurpose;
use Techimium\SoloBooking\App\Constants\PaymentStatus;

class PaymentsListTest extends PaymentsTestCase {

	public function test_anonymous_and_non_admin_requests_are_refused(): void {
		$this->pay();

		$anonymous = $this->dispatch( 'GET', '/payments' );
		$this->assertContains( $anonymous->get_status(), [ 401, 403 ] );
		$this->assertArrayNotHasKey( 'results', (array) ( $anonymous->get_data()['data'] ?? [] ) );

		wp_set_current_user( self::factory()->user->create( [ 'role' => 'editor' ] ) );
		foreach ( [ '/payments', '/payments/summary', '/payments/export' ] as $route ) {
			$this->assertContains( $this->dispatch( 'GET', $route )->get_status(), [ 401, 403 ], $route );
		}
	}

	public function test_filters_apply_before_pagination_with_the_full_total(): void {
		for ( $i = 0; $i < 9; $i++ ) {
			$this->pay( [ 'method' => PaymentMethod::CASH ], [], $this->ago( 1 + $i / 10 ) );
		}
		for ( $i = 0; $i < 16; $i++ ) {
			$this->pay( [ 'status' => $i % 2 === 0 ? PaymentStatus::REJECTED : PaymentStatus::COMPLETED ], [], $this->ago( 2 ) );
		}

		$page = $this->get(
			'/payments',
			[
				'status'   => 'completed',
				'method'   => 'cash',
				'per_page' => 5,
				'page'     => 2,
			]
		);

		$this->assertSame( 9, $page['total'] );
		$this->assertCount( 4, $page['results'] );
		$this->assertFalse( $page['has_more'] );
		foreach ( $page['results'] as $row ) {
			$this->assertSame( [ 'completed', 'cash' ], [ $row['status'], $row['method'] ] );
		}
	}

	public function test_time_basis_is_receipt_for_paid_and_creation_for_pending(): void {
		$paid    = $this->pay( [ 'paid_at' => $this->ago( 0.001 ) ], [], $this->ago( 3 ) );
		$pending = $this->pay(
			[
				'status' => PaymentStatus::PENDING,
				'method' => PaymentMethod::CASH,
			],
			[],
			$this->ago( 3 )
		);

		$this->assertSame( [ $paid->id ], $this->ids( $this->get( '/payments', [ 'period' => 'today' ] ) ) );
		$this->assertSame( [ $paid->id, $pending->id ], $this->ids( $this->get( '/payments', [ 'period' => 'last_7_days' ] ) ) );
	}

	public function test_days_are_business_local(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$payment = $this->pay( [ 'paid_at' => '2026-12-20 02:00:00' ], [], '2026-12-20 02:00:00' );

		$evening = $this->get(
			'/payments',
			[
				'from' => '2026-12-19',
				'to'   => '2026-12-19',
			]
		);
		$this->assertSame( [ $payment->id ], $this->ids( $evening ) );
		$this->assertSame( '2026-12-19 21:00:00', $evening['results'][0]['occurred_local'] );
		$this->assertSame(
			[],
			$this->ids(
				$this->get(
					'/payments',
					[
						'from' => '2026-12-20',
						'to'   => '2026-12-20',
					]
				)
			)
		);

		// Spring-forward day: 03:30 UTC on 2026-03-09 is 23:30 EDT, still 2026-03-08.
		$dst = $this->pay( [ 'paid_at' => '2026-03-09 03:30:00' ], [], '2026-03-09 03:30:00' );
		$this->assertSame(
			[ $dst->id ],
			$this->ids(
				$this->get(
					'/payments',
					[
						'from' => '2026-03-08',
						'to'   => '2026-03-08',
					]
				)
			)
		);
	}

	public function test_search_matches_client_email_service_transaction_and_reference(): void {
		$ana  = $this->pay(
			[ 'transaction_id' => 'pi_ana' ],
			[
				'name'  => 'Ana Lima',
				'email' => 'ana@example.com',
			]
		);
		$ben  = $this->pay(
			[ 'method' => PaymentMethod::CASH ],
			[
				'name'  => 'Ben Ode',
				'email' => 'ben@example.com',
			]
		);
		$type = $this->createBookingType( [ 'name' => 'Portfolio review' ] );
		$cy   = $this->pay(
			[ 'transaction_id' => 'pi_cy' ],
			[
				'name'            => 'Cy Moss',
				'email'           => 'cy@example.com',
				'booking_type_id' => $type->id,
			]
		);
		$this->pay(
			[],
			[
				'name'  => 'Someone Else',
				'email' => 'else@example.com',
			]
		);

		$this->assertSame( [ $ana->id ], $this->ids( $this->get( '/payments', [ 'search' => 'lima' ] ) ) );
		$this->assertSame( [ $ben->id ], $this->ids( $this->get( '/payments', [ 'search' => 'ben@example' ] ) ) );
		$this->assertSame( [ $cy->id ], $this->ids( $this->get( '/payments', [ 'search' => 'portfolio' ] ) ) );
		$this->assertSame( [ $cy->id ], $this->ids( $this->get( '/payments', [ 'search' => 'pi_cy' ] ) ) );
		$byReference = $this->get( '/payments', [ 'search' => 'P-' . $ben->id ] );
		$this->assertSame( [ $ben->id ], $this->ids( $byReference ) );
		$this->assertSame( 1, $byReference['total'] );
		$this->assertSame( 'P-' . $ben->id, $byReference['results'][0]['reference'] );
		$this->assertSame( 0, $this->get( '/payments', [ 'search' => 'nobody%' ] )['total'] );
	}

	public function test_sorting_is_whitelisted_with_a_stable_id_tie_break(): void {
		$cy  = $this->pay( [ 'amount' => 1000 ], [ 'name' => 'Cy' ], $this->ago( 1 ) );
		$ana = $this->pay( [ 'amount' => 1000 ], [ 'name' => 'Ana' ], $this->ago( 2 ) );
		$ben = $this->pay( [ 'amount' => 5000 ], [ 'name' => 'Ben' ], $this->ago( 3 ) );

		$this->assertSame(
			[ $ana->id, $ben->id, $cy->id ],
			$this->ids(
				$this->get(
					'/payments',
					[
						'sort'      => 'client',
						'direction' => 'asc',
					]
				)
			)
		);
		$this->assertSame(
			[ $ben->id, $ana->id, $cy->id ],
			$this->ids(
				$this->get(
					'/payments',
					[
						'sort'      => 'amount',
						'direction' => 'desc',
					]
				)
			)
		);
		$this->assertSame(
			[ $cy->id, $ana->id, $ben->id ],
			$this->ids(
				$this->get(
					'/payments',
					[
						'sort'      => 'amount',
						'direction' => 'asc',
					]
				)
			)
		);
		$this->assertSame( [ $cy->id, $ana->id, $ben->id ], $this->ids( $this->get( '/payments', [ 'sort' => 'drop table' ] ) ) );
	}

	public function test_state_mapping_and_closed_payments(): void {
		$live      = $this->pay(
			[
				'status' => PaymentStatus::PENDING,
				'method' => PaymentMethod::CASH,
			]
		);
		$cancelled = $this->pay(
			[
				'status' => PaymentStatus::PENDING,
				'method' => PaymentMethod::CASH,
			],
			[ 'status' => BookingStatus::CANCELLED ]
		);
		$expired   = $this->pay( [ 'status' => PaymentStatus::PENDING ], [ 'status' => BookingStatus::EXPIRED ] );

		$this->assertSame( [ $live->id ], $this->ids( $this->get( '/payments', [ 'status' => 'pending' ] ) ) );
		$closed = $this->get(
			'/payments',
			[
				'status'    => 'closed',
				'sort'      => 'date',
				'direction' => 'asc',
			]
		);
		$this->assertEqualsCanonicalizing( [ $cancelled->id, $expired->id ], $this->ids( $closed ) );
		foreach ( $closed['results'] as $row ) {
			$this->assertSame( 'closed', $row['state'] );
			$this->assertFalse( $row['can_mark_paid'] );
		}
		$this->assertSame( 3, $this->get( '/payments', [ 'status' => 'all' ] )['total'] );
	}

	public function test_rows_carry_the_booking_and_never_the_gateway_payload(): void {
		$deposit = $this->pay(
			[
				'transaction_id' => 'pi_1',
				'data'           => [ 'client_secret' => 'secret' ],
			]
		);
		$full    = $this->pay(
			[
				'method' => PaymentMethod::CASH,
				'amount' => 12000,
			],
			[],
			$this->ago( 1 )
		);

		$rows = $this->get( '/payments' )['results'];

		$this->assertSame( $deposit->id, $rows[0]['id'] );
		$this->assertSame( PaymentPurpose::DEPOSIT, $rows[0]['purpose'] );
		$this->assertSame( 'USD', $rows[0]['currency'] );
		$this->assertSame( 3000, $rows[0]['received_amount'] );
		$this->assertSame( 'pi_1', $rows[0]['reference'] );
		$this->assertSame( 'Strategy session', $rows[0]['booking']['service'] );
		$this->assertSame( 'Ana Lima', $rows[0]['booking']['name'] );
		$this->assertArrayNotHasKey( 'data', $rows[0] );
		$this->assertStringNotContainsString( 'secret', (string) wp_json_encode( $rows ) );

		$this->assertSame( $full->id, $rows[1]['id'] );
		$this->assertSame( PaymentPurpose::FULL, $rows[1]['purpose'] );
	}

	/** @dataProvider invalidFilters */
	public function test_invalid_filters_are_422( array $query ): void {
		$response = $this->get( '/payments', $query, 422 );

		$this->assertFalse( $response['success'] );
		$this->assertNotEmpty( $response['message'] );
	}

	public function invalidFilters(): array {
		return [
			'status'   => [ [ 'status' => 'foo' ] ],
			'method'   => [ [ 'method' => 'paypal' ] ],
			'period'   => [ [ 'period' => 'decade' ] ],
			'only'     => [ [ 'from' => '2026-12-01' ] ],
			'reversed' => [
				[
					'from' => '2026-12-10',
					'to'   => '2026-12-01',
				],
			],
			'too long' => [
				[
					'from' => '2025-01-01',
					'to'   => '2026-02-04',
				],
			],
			'bad date' => [
				[
					'from' => '2026-02-30',
					'to'   => '2026-03-01',
				],
			],
			'search'   => [ [ 'search' => str_repeat( 'a', 101 ) ] ],
		];
	}

	public function test_per_page_is_clamped_and_non_numeric_falls_back(): void {
		for ( $i = 0; $i < 12; $i++ ) {
			$this->pay();
		}

		$this->assertSame( 100, $this->get( '/payments', [ 'per_page' => 500 ] )['limit'] );
		$this->assertSame( 1, $this->get( '/payments', [ 'per_page' => 0 ] )['limit'] );
		$this->assertSame( 10, $this->get( '/payments', [ 'per_page' => 'many' ] )['limit'] );
		$this->assertCount( 10, $this->get( '/payments' )['results'] );
	}

	public function test_only_read_routes_exist(): void {
		$this->actAsAdmin();

		$this->assertSame( 404, $this->dispatch( 'DELETE', '/payments/1' )->get_status() );
		$this->assertSame( 404, $this->dispatch( 'POST', '/payments' )->get_status() );
		$this->assertSame( 404, $this->dispatch( 'PUT', '/payments/1' )->get_status() );
		$this->assertSame( 404, $this->dispatch( 'POST', '/payments/summary' )->get_status() );
	}
}
