<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;

class DashboardTest extends DashboardTestCase {

	public function test_summary_shape_has_no_legacy_keys_or_setup(): void {
		$this->bookingAt( '2026-12-16 16:00:00', '2026-12-16 17:00:00' );

		$data = $this->summary();

		$this->assertSame(
			[ 'now', 'business_tz', 'today', 'owner', 'today_bookings', 'upcoming_bookings', 'attention' ],
			array_keys( $data )
		);
		$this->assertSame( '2026-12-16T14:30:00Z', $data['now'] );
		$this->assertSame( 'UTC', $data['business_tz'] );
		$this->assertSame( '2026-12-16', $data['today'] );
	}

	public function test_booking_fields(): void {
		$payment = $this->payment( PaymentMethod::CASH, PaymentStatus::PENDING, 1500 );
		$this->bookingAt(
			'2026-12-16 16:00:00',
			'2026-12-16 17:00:00',
			[
				'payment_id'  => $payment->id,
				'description' => 'Notes',
			]
		);

		$booking = $this->summary()['today_bookings'][0];

		$this->assertSame( 'Consultation', $booking['service'] );
		$this->assertSame( 60, $booking['duration'] );
		$this->assertSame( 'jane@example.com', $booking['email'] );
		$this->assertSame( 'Notes', $booking['description'] );
		$this->assertSame( '2026-12-16 16:00:00', $booking['start_utc'] );
		$this->assertSame(
			[
				'id'     => $payment->id,
				'method' => 'cash',
				'status' => 'pending',
				'amount' => 1500,
			],
			$booking['payment']
		);
	}

	public function test_buffer_minutes_use_the_type_buffer_else_the_default(): void {
		$this->setOption( 'buffer_after', '10' );
		$buffered = $this->createBookingType(
			[
				'name'        => 'Long',
				'buffer_time' => 25,
			]
		);
		$this->bookingAt( '2026-12-16 15:00:00', '2026-12-16 16:00:00' );
		$this->bookingAt( '2026-12-16 17:00:00', '2026-12-16 18:00:00', [ 'booking_type_id' => $buffered->id ] );

		$buffers = array_column( $this->summary()['today_bookings'], 'buffer_minutes' );

		$this->assertSame( [ 10, 25 ], $buffers );
	}

	public function test_in_progress_and_finished_bookings_are_in_today(): void {
		$this->bookingAt( '2026-12-16 09:00:00', '2026-12-16 10:00:00', [ 'name' => 'Done' ] );
		$this->bookingAt( '2026-12-16 14:20:00', '2026-12-16 15:20:00', [ 'name' => 'Running' ] );
		$this->bookingAt( '2026-12-16 18:00:00', '2026-12-16 19:00:00', [ 'name' => 'Later' ] );

		$names = array_column( $this->summary()['today_bookings'], 'name' );

		$this->assertSame( [ 'Done', 'Running', 'Later' ], $names );
	}

	public function test_upcoming_starts_after_today_and_is_limited(): void {
		$this->bookingAt( '2026-12-16 18:00:00', '2026-12-16 19:00:00', [ 'name' => 'Today' ] );
		for ( $i = 1; $i <= 12; $i++ ) {
			$day = gmdate( 'Y-m-d', strtotime( "2026-12-16 +$i days" ) );
			$this->bookingAt( "$day 10:00:00", "$day 11:00:00", [ 'name' => "Next $i" ] );
		}

		$upcoming = $this->summary()['upcoming_bookings'];

		$this->assertCount( 10, $upcoming );
		$this->assertSame( 'Next 1', $upcoming[0]['name'] );
		$this->assertNotContains( 'Today', array_column( $upcoming, 'name' ) );
	}

	public function test_inactive_statuses_are_not_listed(): void {
		foreach ( [ BookingStatus::CANCELLED, BookingStatus::REJECTED, BookingStatus::EXPIRED ] as $status ) {
			$this->bookingAt( '2026-12-16 18:00:00', '2026-12-16 19:00:00', [ 'status' => $status ] );
			$this->bookingAt( '2026-12-18 18:00:00', '2026-12-18 19:00:00', [ 'status' => $status ] );
		}
		$this->bookingAt( '2026-12-16 20:00:00', '2026-12-16 21:00:00', [ 'status' => BookingStatus::PENDING ] );

		$data = $this->summary();

		$this->assertCount( 1, $data['today_bookings'] );
		$this->assertCount( 0, $data['upcoming_bookings'] );
	}

	public function test_today_follows_the_business_local_day(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		// 2026-12-20 03:00 UTC is 22:00 on the 19th in New York.
		$now = $this->now( '2026-12-20 03:00:00' );
		$this->bookingAt(
			'2026-12-19 20:00:00',
			'2026-12-19 21:00:00',
			[
				'name'        => 'Local today',
				'start_local' => '2026-12-19 15:00:00',
				'end_local'   => '2026-12-19 16:00:00',
			]
		);
		$this->bookingAt(
			'2026-12-20 15:00:00',
			'2026-12-20 16:00:00',
			[
				'name'        => 'Local tomorrow',
				'start_local' => '2026-12-20 10:00:00',
				'end_local'   => '2026-12-20 11:00:00',
			]
		);

		$data = $this->summary( $now );

		$this->assertSame( '2026-12-19', $data['today'] );
		$this->assertSame( 'America/New_York', $data['business_tz'] );
		$this->assertSame( [ 'Local today' ], array_column( $data['today_bookings'], 'name' ) );
		$this->assertSame( [ 'Local tomorrow' ], array_column( $data['upcoming_bookings'], 'name' ) );
	}

	public function test_today_on_a_dst_day_spans_23_hours(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$now = $this->now( '2026-03-08 17:00:00' );
		$this->bookingAt( '2026-03-08 05:00:00', '2026-03-08 06:00:00', [ 'name' => 'First' ] );
		$this->bookingAt( '2026-03-09 03:30:00', '2026-03-09 04:00:00', [ 'name' => 'Last' ] );
		$this->bookingAt( '2026-03-09 04:00:00', '2026-03-09 05:00:00', [ 'name' => 'Tomorrow' ] );

		$data = $this->summary( $now );

		$this->assertSame( [ 'First', 'Last' ], array_column( $data['today_bookings'], 'name' ) );
		$this->assertSame( [ 'Tomorrow' ], array_column( $data['upcoming_bookings'], 'name' ) );
	}

	public function test_owner_name_falls_back_to_the_current_user(): void {
		$this->actAsAdmin();
		$this->setOption( 'name', 'Maya Bennett' );
		$this->setOption( 'business_name', 'Bennett Studio' );
		$this->assertSame(
			[
				'name'          => 'Maya Bennett',
				'business_name' => 'Bennett Studio',
			],
			$this->summary()['owner']
		);

		$this->setOption( 'name', '' );
		$this->assertSame( wp_get_current_user()->display_name, $this->summary()['owner']['name'] );
	}

	public function test_endpoints_reject_non_admins(): void {
		wp_set_current_user( 0 );
		rest_get_server();

		foreach ( [ '/dashboard', '/dashboard/calendar', '/dashboard/day', '/dashboard/statistics' ] as $route ) {
			$this->assertSame( 403, $this->dispatch( 'GET', $route )->get_status(), $route );
		}
	}

	public function test_the_endpoint_returns_the_summary_for_an_admin(): void {
		$this->actAsAdmin();

		$response = $this->dispatch( 'GET', '/dashboard' );

		$this->assertSame( 200, $response->get_status() );
		$this->assertTrue( $response->get_data()['success'] );
		$this->assertArrayHasKey( 'attention', $response->get_data()['data'] );
	}
}
