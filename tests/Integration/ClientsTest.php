<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\Enums\BookingStatus;

class ClientsTest extends IntegrationTestCase {

	private function booking( string $email, string $daysFromNow, array $overrides = array() ): Booking {
		$type = $this->createBookingType();
		$date = gmdate( 'Y-m-d', strtotime( "$daysFromNow days" ) );

		return Booking::create(
			array_merge(
				array(
					'booking_type_id' => $type->id,
					'name'            => 'Ana',
					'phone'           => '555-0100',
					'email'           => $email,
					'start_local'     => "$date 10:00:00",
					'end_local'       => "$date 11:00:00",
					'start_utc'       => "$date 10:00:00",
					'end_utc'         => "$date 11:00:00",
					'business_tz'     => 'UTC',
					'amount'          => 5000,
					'paid_amount'     => 0,
					'status'          => BookingStatus::APPROVED,
				),
				$overrides
			)
		);
	}

	private function clients( array $query = array() ): array {
		$this->actAsAdmin();

		return $this->dispatch( 'GET', '/clients', $query )->get_data()['data'];
	}

	public function test_bookings_group_by_email_ignoring_case(): void {
		$this->booking( 'ana@example.com', '-10' );
		$this->booking( 'ana@example.com', '-5' );
		$this->booking( 'Ana@Example.com', '-2' );
		$this->booking( 'bob@example.com', '-1', array( 'name' => 'Bob' ) );

		$data = $this->clients();

		$this->assertSame( 2, $data['total'] );
		$this->assertSame( 'Bob', $data['results'][0]['name'] );
		$this->assertSame( 3, $data['results'][1]['bookings_count'] );
	}

	public function test_name_and_phone_come_from_the_latest_booking(): void {
		$this->booking(
			'ana@example.com',
			'-10',
			array(
				'name'  => 'Ana Old',
				'phone' => '111',
			)
		);
		$this->booking(
			'ana@example.com',
			'-5',
			array(
				'name'  => 'Ana New',
				'phone' => '222',
			)
		);

		$row = $this->clients()['results'][0];

		$this->assertSame( 'Ana New', $row['name'] );
		$this->assertSame( '222', $row['phone'] );
	}

	public function test_totals_last_and_next_booking(): void {
		$past = $this->booking( 'ana@example.com', '-5', array( 'paid_amount' => 3000 ) );
		$this->booking( 'ana@example.com', '-9', array( 'paid_amount' => 2000 ) );
		$this->booking( 'ana@example.com', '-1', array( 'status' => BookingStatus::CANCELLED ) );
		$next = $this->booking( 'ana@example.com', '4' );
		$this->booking( 'ana@example.com', '2', array( 'status' => BookingStatus::CANCELLED ) );

		$row = $this->clients()['results'][0];

		$this->assertSame( 5, $row['bookings_count'] );
		$this->assertSame( 5000, $row['total_paid'] );
		$this->assertSame( $past->start_local, $row['last_booking'] );
		$this->assertSame( $next->start_local, $row['next_booking'] );
	}

	public function test_a_client_without_upcoming_bookings_has_no_next_booking(): void {
		$this->booking( 'ana@example.com', '-3' );

		$this->assertNull( $this->clients()['results'][0]['next_booking'] );
	}

	public function test_search_matches_name_email_or_phone_of_any_booking(): void {
		$this->booking( 'ana@example.com', '-10', array( 'phone' => '555-0111' ) );
		$this->booking( 'ana@example.com', '-5', array( 'phone' => '999' ) );
		$this->booking(
			'bob@example.com',
			'-1',
			array(
				'name'  => 'Bob',
				'phone' => '777',
			)
		);

		$byPhone = $this->clients( array( 'search' => '555-01' ) );
		$this->assertSame( 1, $byPhone['total'] );
		$this->assertSame( 2, $byPhone['results'][0]['bookings_count'] );
		$this->assertSame( 1, $this->clients( array( 'search' => 'bob@' ) )['total'] );
		$this->assertSame( 1, $this->clients( array( 'search' => 'Bob' ) )['total'] );
		$this->assertSame( 0, $this->clients( array( 'search' => 'nobody' ) )['total'] );
	}

	public function test_results_are_paginated(): void {
		for ( $i = 1; $i <= 12; $i++ ) {
			$this->booking( "client$i@example.com", (string) -$i );
		}

		$first  = $this->clients();
		$second = $this->clients( array( 'page' => 2 ) );

		$this->assertSame( 12, $first['total'] );
		$this->assertSame( 10, $first['count'] );
		$this->assertTrue( $first['has_more'] );
		$this->assertSame( 2, $second['count'] );
		$this->assertFalse( $second['has_more'] );
		$this->assertSame( 'client1@example.com', $first['results'][0]['email'] );
		$this->assertSame( 'client12@example.com', $second['results'][1]['email'] );
	}

	public function test_client_bookings_are_newest_first_and_match_email_case_insensitively(): void {
		$old = $this->booking( 'ana@example.com', '-10' );
		$new = $this->booking( 'Ana@Example.com', '-2' );
		$this->booking( 'bob@example.com', '-1' );
		$this->actAsAdmin();

		$data = $this->dispatch( 'GET', '/clients/bookings', array( 'email' => 'ana@example.com' ) )->get_data()['data'];

		$this->assertSame( array( $new->id, $old->id ), array_map( static fn( $b ) => $b['id'], $data ) );
	}

	public function test_expired_bookings_are_not_counted_and_do_not_make_a_client(): void {
		$this->booking( 'ana@example.com', '-5', array( 'paid_amount' => 1000 ) );
		$this->booking(
			'ana@example.com',
			'-3',
			array(
				'status'      => BookingStatus::EXPIRED,
				'paid_amount' => 500,
			)
		);
		$this->booking( 'ghost@example.com', '-2', array( 'status' => BookingStatus::EXPIRED ) );
		$this->actAsAdmin();

		$data    = $this->clients();
		$history = $this->dispatch( 'GET', '/clients/bookings', array( 'email' => 'ana@example.com' ) )->get_data()['data'];

		$this->assertSame( 1, $data['total'] );
		$this->assertSame( 1, $data['results'][0]['bookings_count'] );
		$this->assertSame( 1000, $data['results'][0]['total_paid'] );
		$this->assertCount( 1, $history );
	}

	public function test_anonymous_requests_are_refused(): void {
		$this->booking( 'ana@example.com', '-1' );

		foreach ( array( '/clients', '/clients/bookings' ) as $route ) {
			$response = $this->dispatch( 'GET', $route, array( 'email' => 'ana@example.com' ) );

			$this->assertContains( $response->get_status(), array( 401, 403 ) );
			$this->assertArrayNotHasKey( 'success', (array) $response->get_data() );
		}
	}
}
