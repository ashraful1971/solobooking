<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;

class BookingListTest extends IntegrationTestCase {

	private BookingType $type;

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->type = $this->createBookingType();
	}

	/** A booking starting $minutes from now (negative = past), lasting $length minutes. */
	private function startingIn( int $minutes, string $name, array $overrides = [], int $length = 60 ): Booking {
		$start = gmdate( 'Y-m-d H:i:s', time() + $minutes * 60 );
		$end   = gmdate( 'Y-m-d H:i:s', time() + ( $minutes + $length ) * 60 );

		return $this->booking( $start, $end, $name, $overrides );
	}

	private function booking( string $startUtc, string $endUtc, string $name, array $overrides = [], string $startLocal = '', string $endLocal = '' ): Booking {
		return $this->storeBooking(
			array_merge(
				[
					'booking_type_id' => $this->type->id,
					'name'            => $name,
					'phone'           => '555',
					'email'           => strtolower( str_replace( ' ', '', $name ) ) . '@example.com',
					'amount'          => 5000,
					'paid_amount'     => 0,
					'start_local'     => $startLocal === '' ? $startUtc : $startLocal,
					'end_local'       => $endLocal === '' ? $endUtc : $endLocal,
					'start_utc'       => $startUtc,
					'end_utc'         => $endUtc,
					'business_tz'     => 'UTC',
					'status'          => BookingStatus::APPROVED,
				],
				$overrides
			)
		);
	}

	private function list( array $query = [], int $status = 200 ): array {
		$this->actAsAdmin();
		$response = $this->dispatch( 'GET', '/bookings', $query );
		$this->assertSame( $status, $response->get_status(), wp_json_encode( $response->get_data() ) );

		return $response->get_data()['data'] ?? $response->get_data();
	}

	private function names( array $data ): array {
		return array_map( static fn ( array $b ) => $b['name'], $data['results'] );
	}

	private function seedViews(): void {
		$this->startingIn( -3000, 'Past old' );
		$this->startingIn( -200, 'Past recent' );
		$this->startingIn( -30, 'In progress' );
		$this->startingIn( 120, 'Soon' );
		$this->startingIn( 2000, 'Later' );
		$this->startingIn( 600, 'Pending card', [ 'status' => BookingStatus::PENDING ] );
		$this->startingIn( 900, 'Cancelled future', [ 'status' => BookingStatus::CANCELLED ] );
		$this->startingIn( -500, 'Expired past', [ 'status' => BookingStatus::EXPIRED ] );
	}

	public function test_each_view_has_its_members_and_order(): void {
		$this->seedViews();

		$this->assertSame( [ 'In progress', 'Soon', 'Pending card', 'Later' ], $this->names( $this->list( [ 'view' => 'upcoming' ] ) ) );
		$this->assertSame( [ 'Pending card' ], $this->names( $this->list( [ 'view' => 'pending' ] ) ) );
		$this->assertSame( [ 'Past recent', 'Expired past', 'Past old' ], $this->names( $this->list( [ 'view' => 'past' ] ) ) );
		$this->assertSame(
			[ 'In progress', 'Soon', 'Pending card', 'Cancelled future', 'Later', 'Past recent', 'Expired past', 'Past old' ],
			$this->names( $this->list( [ 'view' => 'all' ] ) )
		);
	}

	public function test_all_keeps_its_order_across_a_page_boundary(): void {
		$this->seedViews();

		$first  = $this->list(
			[
				'view'     => 'all',
				'per_page' => 3,
			]
		);
		$second = $this->list(
			[
				'view'     => 'all',
				'per_page' => 3,
				'page'     => 2,
			]
		);
		$third  = $this->list(
			[
				'view'     => 'all',
				'per_page' => 3,
				'page'     => 3,
			]
		);

		$this->assertSame( 8, $first['total'] );
		$this->assertSame(
			[ 'In progress', 'Soon', 'Pending card', 'Cancelled future', 'Later', 'Past recent', 'Expired past', 'Past old' ],
			array_merge( $this->names( $first ), $this->names( $second ), $this->names( $third ) )
		);
	}

	public function test_service_and_date_filters_use_the_business_day(): void {
		$this->setOption( 'business_timezone', 'America/New_York' );
		$other = $this->createBookingType( [ 'name' => 'Massage' ] );
		// 23:30 on May 6 in New York is 03:30 UTC on May 7.
		$this->booking( '2030-05-07 03:30:00', '2030-05-07 04:30:00', 'Late evening', [], '2030-05-06 23:30:00', '2030-05-07 00:30:00' );
		$this->booking( '2030-05-07 14:00:00', '2030-05-07 15:00:00', 'Next day', [ 'booking_type_id' => $other->id ], '2030-05-07 10:00:00', '2030-05-07 11:00:00' );

		$this->assertSame( [ 'Late evening' ], $this->names( $this->list( [ 'date' => '2030-05-06' ] ) ) );
		$this->assertSame( [ 'Next day' ], $this->names( $this->list( [ 'date' => '2030-05-07' ] ) ) );
		$this->assertSame( [ 'Next day' ], $this->names( $this->list( [ 'booking_type_id' => $other->id ] ) ) );
		$this->assertSame( [], $this->names( $this->list( [ 'booking_type_id' => 99999 ] ) ) );
	}

	public function test_status_and_search_filter_before_pagination_with_a_full_total(): void {
		for ( $i = 0; $i < 13; $i++ ) {
			$this->startingIn( 100 + $i * 90, "Grace {$i}" );
		}
		$this->startingIn( 50, 'Alan' );
		$this->startingIn( 60, 'Grace pending', [ 'status' => BookingStatus::PENDING ] );

		$page = $this->list(
			[
				'view'     => 'all',
				'status'   => 'approved',
				'search'   => 'grace',
				'per_page' => 5,
				'page'     => 3,
			]
		);

		$this->assertSame( 13, $page['total'] );
		$this->assertSame( 3, $page['count'] );
		$this->assertFalse( $page['has_more'] );
		$this->assertSame( [ 'Grace 10', 'Grace 11', 'Grace 12' ], $this->names( $page ) );
	}

	public function test_per_page_defaults_caps_and_rejects_garbage(): void {
		for ( $i = 0; $i < 12; $i++ ) {
			$this->startingIn( 100 + $i * 90, "B{$i}" );
		}

		$this->assertSame( 10, $this->list()['limit'] );
		$this->assertSame( 100, $this->list( [ 'per_page' => 500 ] )['limit'] );
		$this->list( [ 'per_page' => 'lots' ], 422 );
		$this->list( [ 'per_page' => 0 ], 422 );
		$this->list( [ 'per_page' => -3 ], 422 );
	}

	public function test_invalid_view_date_and_status_are_rejected(): void {
		$this->list( [ 'view' => 'soon' ], 422 );
		$this->list( [ 'date' => '2030-02-30' ], 422 );
		$this->list( [ 'date' => 'tomorrow' ], 422 );
		$this->list( [ 'status' => 'paid' ], 422 );
	}

	public function test_visitors_are_refused(): void {
		wp_set_current_user( 0 );

		$this->assertContains( $this->dispatch( 'GET', '/bookings' )->get_status(), [ 401, 403 ] );
	}

	public function test_summary_covers_the_whole_calendar_and_today_is_the_business_date(): void {
		$this->seedViews();
		$this->setOption( 'business_timezone', 'Pacific/Auckland' );

		$data = $this->list(
			[
				'view'   => 'past',
				'search' => 'nobody',
			]
		);

		$this->assertSame( [], $data['results'] );
		$this->assertSame( ( new \DateTimeImmutable( 'now', new \DateTimeZone( 'Pacific/Auckland' ) ) )->format( 'Y-m-d' ), $data['today'] );
		$this->assertSame( 4, $data['summary']['upcoming'] );
		$this->assertSame( 1, $data['summary']['pending'] );
		$this->assertSame( 8, $data['summary']['all'] );
		$this->assertArrayNotHasKey( 'counts', $data );
	}

	public function test_summary_today_counts_slot_holders_starting_today(): void {
		$this->setOption( 'business_timezone', 'UTC' );
		$today = gmdate( 'Y-m-d' );
		$this->booking( "{$today} 00:00:00", "{$today} 00:30:00", 'Early' );
		$this->booking( "{$today} 23:00:00", "{$today} 23:30:00", 'Late', [ 'status' => BookingStatus::PENDING ] );
		$this->booking( "{$today} 12:00:00", "{$today} 13:00:00", 'Cancelled', [ 'status' => BookingStatus::CANCELLED ] );

		$this->assertSame( 2, $this->list()['summary']['today'] );
	}

	public function test_locate_returns_the_page_that_holds_the_booking(): void {
		$ids = [];
		for ( $i = 0; $i < 14; $i++ ) {
			$ids[] = $this->startingIn( 100 + $i * 90, "U{$i}" )->id;
		}
		$past = [];
		for ( $i = 0; $i < 8; $i++ ) {
			$past[] = $this->startingIn( -200 - $i * 90, "P{$i}" )->id;
		}

		$found = $this->list(
			[
				'view'     => 'upcoming',
				'per_page' => 6,
				'locate'   => $ids[13],
			]
		);
		$this->assertSame( 3, $found['current_page'] );
		$this->assertContains( 'U13', $this->names( $found ) );

		$this->assertSame(
			2,
			$this->list(
				[
					'view'     => 'past',
					'per_page' => 6,
					'locate'   => $past[7],
				]
			)['current_page']
		);
		$this->assertSame(
			1,
			$this->list(
				[
					'view'     => 'all',
					'per_page' => 6,
					'locate'   => $ids[13],
				]
			)['current_page']
		);
		$this->assertSame(
			2,
			$this->list(
				[
					'view'     => 'upcoming',
					'per_page' => 6,
					'page'     => 2,
					'locate'   => $past[0],
				]
			)['current_page']
		);
	}

	public function test_every_booking_embeds_its_service(): void {
		$this->startingIn( 100, 'With type' );

		$row = $this->list()['results'][0];

		$this->assertSame( 'Consultation', $row['booking_type']['name'] );
		$this->assertSame( 60, $row['booking_type']['duration'] );
	}
}
