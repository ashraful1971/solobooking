<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;

class PaymentsListTest extends PaymentsTestCase {

	public function test_anonymous_and_non_admin_requests_are_refused(): void {
		$this->pay();

		$anonymous = $this->dispatch( 'GET', '/payments' );
		$this->assertContains( $anonymous->get_status(), array( 401, 403 ) );
		$this->assertArrayNotHasKey( 'results', (array) ( $anonymous->get_data()['data'] ?? array() ) );

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'editor' ) ) );
		foreach ( array( '/payments', '/payments/summary', '/payments/export' ) as $route ) {
			$this->assertContains( $this->dispatch( 'GET', $route )->get_status(), array( 401, 403 ), $route );
		}
	}

	public function test_filters_apply_before_pagination_with_the_full_total(): void {
		for ( $i = 0; $i < 9; $i++ ) {
			$this->pay( array( 'method' => PaymentMethod::CASH ), array(), $this->ago( 1 + $i / 10 ) );
		}
		for ( $i = 0; $i < 16; $i++ ) {
			$this->pay( array( 'status' => 0 === $i % 2 ? PaymentStatus::REJECTED : PaymentStatus::COMPLETED ), array(), $this->ago( 2 ) );
		}

		$page = $this->get( '/payments', array( 'status' => 'completed', 'method' => 'cash', 'per_page' => 5, 'page' => 2 ) );

		$this->assertSame( 9, $page['total'] );
		$this->assertCount( 4, $page['results'] );
		$this->assertFalse( $page['has_more'] );
		foreach ( $page['results'] as $row ) {
			$this->assertSame( array( 'completed', 'cash' ), array( $row['status'], $row['method'] ) );
		}
	}

	public function test_time_basis_is_receipt_for_paid_and_creation_for_pending(): void {
		$paid    = $this->pay( array( 'paid_at' => $this->ago( 0.001 ) ), array(), $this->ago( 3 ) );
		$pending = $this->pay( array( 'status' => PaymentStatus::PENDING, 'method' => PaymentMethod::CASH ), array(), $this->ago( 3 ) );

		$this->assertSame( array( $paid->id ), $this->ids( $this->get( '/payments', array( 'period' => 'today' ) ) ) );
		$this->assertSame( array( $paid->id, $pending->id ), $this->ids( $this->get( '/payments', array( 'period' => 'last_7_days' ) ) ) );
	}

	public function test_days_are_business_local(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$payment = $this->pay( array( 'paid_at' => '2026-12-20 02:00:00' ), array(), '2026-12-20 02:00:00' );

		$evening = $this->get( '/payments', array( 'from' => '2026-12-19', 'to' => '2026-12-19' ) );
		$this->assertSame( array( $payment->id ), $this->ids( $evening ) );
		$this->assertSame( '2026-12-19 21:00:00', $evening['results'][0]['occurred_local'] );
		$this->assertSame( array(), $this->ids( $this->get( '/payments', array( 'from' => '2026-12-20', 'to' => '2026-12-20' ) ) ) );

		// Spring-forward day: 03:30 UTC on 2026-03-09 is 23:30 EDT, still 2026-03-08.
		$dst = $this->pay( array( 'paid_at' => '2026-03-09 03:30:00' ), array(), '2026-03-09 03:30:00' );
		$this->assertSame( array( $dst->id ), $this->ids( $this->get( '/payments', array( 'from' => '2026-03-08', 'to' => '2026-03-08' ) ) ) );
	}

	public function test_search_matches_client_email_service_transaction_and_reference(): void {
		$ana  = $this->pay( array( 'transaction_id' => 'pi_ana' ), array( 'name' => 'Ana Lima', 'email' => 'ana@example.com' ) );
		$ben  = $this->pay( array( 'method' => PaymentMethod::CASH ), array( 'name' => 'Ben Ode', 'email' => 'ben@example.com' ) );
		$type = $this->createBookingType( array( 'name' => 'Portfolio review' ) );
		$cy   = $this->pay( array( 'transaction_id' => 'pi_cy' ), array( 'name' => 'Cy Moss', 'email' => 'cy@example.com', 'booking_type_id' => $type->id ) );
		$this->pay( array(), null );

		$this->assertSame( array( $ana->id ), $this->ids( $this->get( '/payments', array( 'search' => 'lima' ) ) ) );
		$this->assertSame( array( $ben->id ), $this->ids( $this->get( '/payments', array( 'search' => 'ben@example' ) ) ) );
		$this->assertSame( array( $cy->id ), $this->ids( $this->get( '/payments', array( 'search' => 'portfolio' ) ) ) );
		$this->assertSame( array( $cy->id ), $this->ids( $this->get( '/payments', array( 'search' => 'pi_cy' ) ) ) );
		$byReference = $this->get( '/payments', array( 'search' => 'P-' . $ben->id ) );
		$this->assertSame( array( $ben->id ), $this->ids( $byReference ) );
		$this->assertSame( 1, $byReference['total'] );
		$this->assertSame( 'P-' . $ben->id, $byReference['results'][0]['reference'] );
		$this->assertSame( 0, $this->get( '/payments', array( 'search' => 'nobody%' ) )['total'] );
	}

	public function test_sorting_is_whitelisted_with_a_stable_id_tie_break(): void {
		$cy  = $this->pay( array( 'amount' => 1000 ), array( 'name' => 'Cy' ), $this->ago( 1 ) );
		$ana = $this->pay( array( 'amount' => 1000 ), array( 'name' => 'Ana' ), $this->ago( 2 ) );
		$ben = $this->pay( array( 'amount' => 5000 ), array( 'name' => 'Ben' ), $this->ago( 3 ) );

		$this->assertSame( array( $ana->id, $ben->id, $cy->id ), $this->ids( $this->get( '/payments', array( 'sort' => 'client', 'direction' => 'asc' ) ) ) );
		$this->assertSame( array( $ben->id, $ana->id, $cy->id ), $this->ids( $this->get( '/payments', array( 'sort' => 'amount', 'direction' => 'desc' ) ) ) );
		$this->assertSame( array( $cy->id, $ana->id, $ben->id ), $this->ids( $this->get( '/payments', array( 'sort' => 'amount', 'direction' => 'asc' ) ) ) );
		$this->assertSame( array( $cy->id, $ana->id, $ben->id ), $this->ids( $this->get( '/payments', array( 'sort' => 'drop table' ) ) ) );
	}

	public function test_state_mapping_and_closed_payments(): void {
		$live      = $this->pay( array( 'status' => PaymentStatus::PENDING, 'method' => PaymentMethod::CASH ) );
		$cancelled = $this->pay( array( 'status' => PaymentStatus::PENDING, 'method' => PaymentMethod::CASH ), array( 'status' => BookingStatus::CANCELLED ) );
		$expired   = $this->pay( array( 'status' => PaymentStatus::PENDING ), array( 'status' => BookingStatus::EXPIRED ) );
		$orphan    = $this->pay( array( 'status' => PaymentStatus::PENDING ), null );

		$this->assertSame( array( $live->id ), $this->ids( $this->get( '/payments', array( 'status' => 'pending' ) ) ) );
		$closed = $this->get( '/payments', array( 'status' => 'closed', 'sort' => 'date', 'direction' => 'asc' ) );
		$this->assertEqualsCanonicalizing( array( $cancelled->id, $expired->id, $orphan->id ), $this->ids( $closed ) );
		foreach ( $closed['results'] as $row ) {
			$this->assertSame( 'closed', $row['state'] );
			$this->assertFalse( $row['can_mark_paid'] );
		}
		$this->assertSame( 4, $this->get( '/payments', array( 'status' => 'all' ) )['total'] );
	}

	public function test_rows_carry_the_booking_and_never_the_gateway_payload(): void {
		$deposit = $this->pay( array( 'transaction_id' => 'pi_1', 'data' => array( 'client_secret' => 'secret' ) ) );
		$orphan  = $this->pay( array( 'method' => PaymentMethod::CASH, 'amount' => 900 ), null, $this->ago( 1 ) );

		$rows = $this->get( '/payments' )['results'];

		$this->assertSame( $deposit->id, $rows[0]['id'] );
		$this->assertTrue( $rows[0]['is_deposit'] );
		$this->assertSame( 3000, $rows[0]['received_amount'] );
		$this->assertSame( 'pi_1', $rows[0]['reference'] );
		$this->assertSame( 'Strategy session', $rows[0]['booking']['service'] );
		$this->assertSame( 'Ana Lima', $rows[0]['booking']['name'] );
		$this->assertArrayNotHasKey( 'data', $rows[0] );
		$this->assertStringNotContainsString( 'secret', (string) wp_json_encode( $rows ) );

		$this->assertSame( $orphan->id, $rows[1]['id'] );
		$this->assertNull( $rows[1]['booking'] );
		$this->assertFalse( $rows[1]['is_deposit'] );
	}

	/** @dataProvider invalidFilters */
	public function test_invalid_filters_are_422( array $query ): void {
		$response = $this->get( '/payments', $query, 422 );

		$this->assertFalse( $response['success'] );
		$this->assertNotEmpty( $response['message'] );
	}

	public function invalidFilters(): array {
		return array(
			'status'   => array( array( 'status' => 'foo' ) ),
			'method'   => array( array( 'method' => 'paypal' ) ),
			'period'   => array( array( 'period' => 'decade' ) ),
			'only'     => array( array( 'from' => '2026-12-01' ) ),
			'reversed' => array( array( 'from' => '2026-12-10', 'to' => '2026-12-01' ) ),
			'too long' => array( array( 'from' => '2025-01-01', 'to' => '2026-02-04' ) ),
			'bad date' => array( array( 'from' => '2026-02-30', 'to' => '2026-03-01' ) ),
			'search'   => array( array( 'search' => str_repeat( 'a', 101 ) ) ),
		);
	}

	public function test_per_page_is_clamped_and_non_numeric_falls_back(): void {
		for ( $i = 0; $i < 12; $i++ ) {
			$this->pay();
		}

		$this->assertSame( 100, $this->get( '/payments', array( 'per_page' => 500 ) )['limit'] );
		$this->assertSame( 1, $this->get( '/payments', array( 'per_page' => 0 ) )['limit'] );
		$this->assertSame( 10, $this->get( '/payments', array( 'per_page' => 'many' ) )['limit'] );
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
