<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Client\ClientService;

class ClientsTest extends IntegrationTestCase {

	private function booking( string $email, string $daysFromNow, array $overrides = [] ): Booking {
		return $this->bookingAt( $email, "$daysFromNow days", $overrides, '10:00:00' );
	}

	private function bookingAt( string $email, string $offset, array $overrides = [], ?string $time = null ): Booking {
		$type  = $overrides['booking_type_id'] ?? $this->createBookingType()->id;
		$start = strtotime( $offset );
		$from  = $time === null ? gmdate( 'Y-m-d H:i:s', $start ) : gmdate( 'Y-m-d', $start ) . " $time";
		$to    = gmdate( 'Y-m-d H:i:s', strtotime( $from . ' UTC' ) + 3600 );

		return $this->storeBooking(
			array_merge(
				[
					'booking_type_id' => $type,
					'name'            => 'Ana',
					'phone'           => '555-0100',
					'email'           => $email,
					'start_local'     => $from,
					'end_local'       => $to,
					'start_utc'       => $from,
					'end_utc'         => $to,
					'business_tz'     => 'UTC',
					'amount'          => 5000,
					'paid_amount'     => 0,
					'status'          => BookingStatus::APPROVED,
				],
				$overrides
			)
		);
	}

	private function clients( array $query = [] ): array {
		$this->actAsAdmin();

		$response = $this->dispatch( 'GET', '/clients', $query );
		$this->assertSame( 200, $response->get_status(), wp_json_encode( $response->get_data() ) );

		return $response->get_data()['data'];
	}

	private function emails( array $data ): array {
		return array_map( static fn( $row ) => $row['email'], $data['results'] );
	}

	private function profile( string $email ): array {
		$this->actAsAdmin();

		return $this->dispatch( 'GET', '/clients/profile', [ 'email' => $email ] )->get_data()['data'];
	}

	/** Twelve clients c01…c12 with 1…12 € paid and no upcoming booking. */
	private function twelveClients(): void {
		for ( $i = 1; $i <= 12; $i++ ) {
			$this->booking(
				sprintf( 'c%02d@example.com', $i ),
				(string) -$i,
				[
					'name'        => sprintf( 'C%02d', $i ),
					'paid_amount' => $i * 100,
				]
			);
		}
	}

	// ── Grouping and aggregates ─────────────────────────────────────────────

	public function test_bookings_group_by_email_ignoring_case(): void {
		$this->booking( 'ana@example.com', '-10' );
		$this->booking( 'ana@example.com', '-5' );
		$this->booking( 'Ana@Example.com', '-2' );
		$this->booking( 'bob@example.com', '-1', [ 'name' => 'Bob' ] );

		$data = $this->clients( [ 'sort' => 'name' ] );

		$this->assertSame( 2, $data['total'] );
		$this->assertSame( 3, $data['results'][0]['bookings_count'] );
		$this->assertSame( 'Bob', $data['results'][1]['name'] );
	}

	public function test_name_and_phone_come_from_the_latest_booking(): void {
		$this->booking(
			'ana@example.com',
			'-10',
			[
				'name'  => 'Ana Old',
				'phone' => '111',
			]
		);
		$this->booking(
			'ana@example.com',
			'-5',
			[
				'name'  => 'Ana New',
				'phone' => '222',
			]
		);

		$row = $this->clients()['results'][0];

		$this->assertSame( 'Ana New', $row['name'] );
		$this->assertSame( '222', $row['phone'] );
	}

	public function test_totals_last_and_next_booking(): void {
		$past = $this->booking( 'ana@example.com', '-5', [ 'paid_amount' => 3000 ] );
		$this->booking( 'ana@example.com', '-9', [ 'paid_amount' => 2000 ] );
		$this->booking( 'ana@example.com', '-1', [ 'status' => BookingStatus::CANCELLED ] );
		$next = $this->booking( 'ana@example.com', '4' );
		$this->booking( 'ana@example.com', '2', [ 'status' => BookingStatus::CANCELLED ] );

		$row = $this->clients()['results'][0];

		$this->assertSame( 5, $row['bookings_count'] );
		$this->assertSame( 5000, $row['total_paid'] );
		$this->assertSame( $past->start_local, $row['last_booking'] );
		$this->assertSame( $next->start_local, $row['next_booking'] );
	}

	public function test_paid_is_what_was_received_not_the_price(): void {
		$this->booking(
			'ana@example.com',
			'-2',
			[
				'amount'      => 12000,
				'paid_amount' => 3000,
			]
		);

		$this->assertSame( 3000, $this->clients()['results'][0]['total_paid'] );
	}

	public function test_expired_bookings_are_not_counted_and_do_not_make_a_client(): void {
		$this->booking( 'ana@example.com', '-5', [ 'paid_amount' => 1000 ] );
		$this->booking(
			'ana@example.com',
			'-30',
			[
				'status'      => BookingStatus::EXPIRED,
				'paid_amount' => 500,
			]
		);
		$this->booking( 'ghost@example.com', '-2', [ 'status' => BookingStatus::EXPIRED ] );

		$data    = $this->clients();
		$profile = $this->profile( 'ana@example.com' );

		$this->assertSame( 1, $data['total'] );
		$this->assertSame( 1, $data['results'][0]['bookings_count'] );
		$this->assertSame( 1000, $data['results'][0]['total_paid'] );
		$this->assertCount( 1, $profile['bookings'] );
		$this->assertSame( gmdate( 'Y-m-d', strtotime( '-5 days' ) ) . ' 10:00:00', $profile['client']['first_booking'] );
	}

	// ── Filters ─────────────────────────────────────────────────────────────

	public function test_returning_needs_two_confirmed_bookings(): void {
		$this->booking( 'ana@example.com', '-5' );
		$this->booking( 'ana@example.com', '-3' );
		$this->booking( 'bob@example.com', '-5', [ 'name' => 'Bob' ] );
		$this->booking(
			'bob@example.com',
			'-3',
			[
				'name'   => 'Bob',
				'status' => BookingStatus::CANCELLED,
			]
		);

		$data = $this->clients( [ 'filter' => 'returning' ] );

		$this->assertSame( [ 'ana@example.com' ], $this->emails( $data ) );
		$this->assertTrue( $data['results'][0]['returning'] );
		$this->assertSame( 2, $data['meta']['clients'] );
		$this->assertSame( 1, $data['meta']['returning'] );
	}

	public function test_no_next_booking_ignores_cancelled_future_bookings_and_counts_pending(): void {
		$this->booking( 'ana@example.com', '3' );
		$this->booking( 'bob@example.com', '-3', [ 'name' => 'Bob' ] );
		$this->booking(
			'cy@example.com',
			'3',
			[
				'name'   => 'Cy',
				'status' => BookingStatus::CANCELLED,
			]
		);
		$this->booking(
			'dee@example.com',
			'3',
			[
				'name'   => 'Dee',
				'status' => BookingStatus::PENDING,
			]
		);

		$data = $this->clients(
			[
				'filter' => 'unbooked',
				'sort'   => 'name',
			]
		);

		$this->assertSame( [ 'bob@example.com', 'cy@example.com' ], $this->emails( $data ) );
	}

	public function test_filter_and_search_apply_before_pagination_and_meta_ignores_them(): void {
		$names = [ 'Ana', 'Dana', 'Hannah', 'Jan', 'Lana', 'Nan', 'Pan', 'Stan', 'Tan', 'Bob', 'Cy', 'Ed' ];
		foreach ( $names as $i => $name ) {
			$email = strtolower( $name ) . '@example.com';
			$this->booking( $email, (string) ( -10 - $i ), [ 'name' => $name ] );
			$this->booking( $email, (string) ( -$i - 1 ), [ 'name' => $name ] );
		}
		$this->booking( 'solo-an@example.com', '-2', [ 'name' => 'Solo An' ] );

		$first  = $this->clients(
			[
				'filter'   => 'returning',
				'search'   => 'an',
				'per_page' => 7,
			]
		);
		$second = $this->clients(
			[
				'filter'   => 'returning',
				'search'   => 'an',
				'per_page' => 7,
				'page'     => 2,
			]
		);

		$this->assertSame( 9, $first['total'] );
		$this->assertSame( 7, $first['count'] );
		$this->assertSame( 2, $second['count'] );
		$this->assertEmpty( array_intersect( $this->emails( $first ), $this->emails( $second ) ) );
		$this->assertSame( 13, $first['meta']['clients'] );
		$this->assertSame( 12, $first['meta']['returning'] );
	}

	// ── Sorting ─────────────────────────────────────────────────────────────

	public function test_default_order_is_nearest_next_booking_with_none_last(): void {
		$this->booking( 'none@example.com', '-1', [ 'name' => 'None' ] );
		$this->booking( 'week@example.com', '7', [ 'name' => 'Week' ] );
		$this->bookingAt( 'today@example.com', '+1 hour', [ 'name' => 'Today' ] );
		$this->booking( 'tomorrow@example.com', '1', [ 'name' => 'Tomorrow' ] );

		$this->assertSame(
			[ 'today@example.com', 'tomorrow@example.com', 'week@example.com', 'none@example.com' ],
			$this->emails( $this->clients() )
		);
	}

	public function test_last_and_next_keep_clients_without_a_date_last_in_both_directions(): void {
		$this->booking(
			'none@example.com',
			'-1',
			[
				'name'   => 'None',
				'status' => BookingStatus::CANCELLED,
			]
		);
		$this->booking( 'near@example.com', '1', [ 'name' => 'Near' ] );
		$this->booking( 'far@example.com', '9', [ 'name' => 'Far' ] );

		$this->assertSame(
			[ 'far@example.com', 'near@example.com', 'none@example.com' ],
			$this->emails(
				$this->clients(
					[
						'sort'      => 'next',
						'direction' => 'desc',
					]
				)
			)
		);
		$this->assertSame(
			'none@example.com',
			$this->emails(
				$this->clients(
					[
						'sort'      => 'last',
						'direction' => 'asc',
					]
				)
			)[2]
		);
		$this->assertSame(
			'none@example.com',
			$this->emails(
				$this->clients(
					[
						'sort'      => 'last',
						'direction' => 'desc',
					]
				)
			)[2]
		);
	}

	public function test_each_sort_key_in_both_directions(): void {
		$this->booking(
			'amy@example.com',
			'-9',
			[
				'name'        => 'Amy',
				'paid_amount' => 300,
			]
		);
		$this->booking(
			'bea@example.com',
			'-1',
			[
				'name'        => 'Bea',
				'paid_amount' => 100,
			]
		);
		$this->booking( 'bea@example.com', '-2', [ 'name' => 'Bea' ] );
		$this->booking(
			'cat@example.com',
			'-5',
			[
				'name'        => 'Cat',
				'paid_amount' => 200,
			]
		);

		$this->assertSame( [ 'amy@example.com', 'bea@example.com', 'cat@example.com' ], $this->emails( $this->clients( [ 'sort' => 'name' ] ) ) );
		$this->assertSame(
			[ 'cat@example.com', 'bea@example.com', 'amy@example.com' ],
			$this->emails(
				$this->clients(
					[
						'sort'      => 'name',
						'direction' => 'desc',
					]
				)
			)
		);
		$this->assertSame(
			[ 'bea@example.com', 'amy@example.com', 'cat@example.com' ],
			$this->emails(
				$this->clients(
					[
						'sort'      => 'count',
						'direction' => 'desc',
					]
				)
			)
		);
		$this->assertSame( [ 'amy@example.com', 'cat@example.com', 'bea@example.com' ], $this->emails( $this->clients( [ 'sort' => 'count' ] ) ) );
		$this->assertSame(
			[ 'amy@example.com', 'cat@example.com', 'bea@example.com' ],
			$this->emails(
				$this->clients(
					[
						'sort'      => 'paid',
						'direction' => 'desc',
					]
				)
			)
		);
		$this->assertSame( [ 'bea@example.com', 'cat@example.com', 'amy@example.com' ], $this->emails( $this->clients( [ 'sort' => 'paid' ] ) ) );
		$this->assertSame(
			[ 'bea@example.com', 'cat@example.com', 'amy@example.com' ],
			$this->emails(
				$this->clients(
					[
						'sort'      => 'last',
						'direction' => 'desc',
					]
				)
			)
		);
		$this->assertSame( [ 'amy@example.com', 'cat@example.com', 'bea@example.com' ], $this->emails( $this->clients( [ 'sort' => 'last' ] ) ) );
	}

	public function test_sort_by_name_uses_the_newest_record(): void {
		$this->booking( 'x@example.com', '-9', [ 'name' => 'Zed' ] );
		$this->booking( 'x@example.com', '-2', [ 'name' => 'Amy' ] );
		$this->booking( 'b@example.com', '-1', [ 'name' => 'bert' ] );
		$this->booking( 'e@example.com', '-1', [ 'name' => 'Émile' ] );

		$data = $this->clients( [ 'sort' => 'name' ] );

		$this->assertSame( [ 'Amy', 'bert', 'Émile' ], array_map( static fn( $r ) => $r['name'], $data['results'] ) );
	}

	public function test_ties_break_by_name_and_pages_never_repeat(): void {
		$this->twelveClients();
		$seen = [];

		foreach ( [ 1, 2, 3 ] as $page ) {
			$data = $this->clients(
				[
					'sort'      => 'count',
					'direction' => 'desc',
					'per_page'  => 5,
					'page'      => $page,
				]
			);
			$seen = array_merge( $seen, $this->emails( $data ) );
		}

		$this->assertSame( array_map( static fn( $i ) => sprintf( 'c%02d@example.com', $i ), range( 1, 12 ) ), $seen );
	}

	public function test_sort_and_total_apply_before_pagination(): void {
		$this->twelveClients();

		$page2 = $this->clients(
			[
				'sort'      => 'paid',
				'direction' => 'desc',
				'per_page'  => 7,
				'page'      => 2,
			]
		);
		$page3 = $this->clients(
			[
				'sort'      => 'paid',
				'direction' => 'desc',
				'per_page'  => 5,
				'page'      => 3,
			]
		);

		$this->assertSame( 'c05@example.com', $page2['results'][0]['email'] );
		$this->assertSame( 12, $page3['total'] );
		$this->assertSame( 2, $page3['count'] );
		$this->assertFalse( $page3['has_more'] );
		$this->assertSame( [ 'c02@example.com', 'c01@example.com' ], $this->emails( $page3 ) );
	}

	// ── Search ──────────────────────────────────────────────────────────────

	public function test_search_matches_name_email_or_phone_of_any_booking(): void {
		$this->booking( 'ana@example.com', '-10', [ 'phone' => '555-0111' ] );
		$this->booking( 'ana@example.com', '-5', [ 'phone' => '999' ] );
		$this->booking(
			'bob@example.com',
			'-1',
			[
				'name'  => 'Bob',
				'phone' => '777',
			]
		);

		$byPhone = $this->clients( [ 'search' => '555-01' ] );
		$this->assertSame( 1, $byPhone['total'] );
		$this->assertSame( 2, $byPhone['results'][0]['bookings_count'] );
		$this->assertSame( 1, $this->clients( [ 'search' => 'bob@' ] )['total'] );
		$this->assertSame( 1, $this->clients( [ 'search' => 'Bob' ] )['total'] );
		$this->assertSame( 0, $this->clients( [ 'search' => 'nobody' ] )['total'] );
		$this->assertSame( 2, $this->clients( [ 'search' => '   ' ] )['total'] );
	}

	public function test_digits_only_search_matches_formatted_phones(): void {
		$this->booking( 'ana@example.com', '-1', [ 'phone' => '(555) 010-1' ] );
		$this->booking(
			'bob@example.com',
			'-1',
			[
				'name'  => 'Bob',
				'phone' => '+1.555.999',
			]
		);

		$this->assertSame( [ 'ana@example.com' ], $this->emails( $this->clients( [ 'search' => '5550101' ] ) ) );
		$this->assertSame( [ 'bob@example.com' ], $this->emails( $this->clients( [ 'search' => '1555999' ] ) ) );
		$this->assertSame( 0, $this->clients( [ 'search' => 'a5550101' ] )['total'] );
	}

	public function test_like_wildcards_are_literal(): void {
		$this->booking( 'ana@example.com', '-1', [ 'name' => '100% Ana' ] );
		$this->booking( 'bob@example.com', '-1', [ 'name' => 'Bob' ] );

		$this->assertSame( 1, $this->clients( [ 'search' => '%' ] )['total'] );
		$this->assertSame( 0, $this->clients( [ 'search' => '_ob' ] )['total'] );
	}

	// ── Paging and meta ─────────────────────────────────────────────────────

	public function test_per_page_is_honoured_and_a_page_past_the_end_is_empty(): void {
		$this->twelveClients();

		$this->assertSame( 7, $this->clients( [ 'per_page' => 7 ] )['count'] );
		$this->assertSame( 12, $this->clients( [ 'per_page' => 100 ] )['count'] );
		$this->assertSame( 10, $this->clients()['limit'] );

		$past = $this->clients(
			[
				'page'     => 9,
				'per_page' => 7,
			]
		);
		$this->assertSame( [], $past['results'] );
		$this->assertSame( 12, $past['total'] );
	}

	public function test_meta_today_is_the_business_local_date(): void {
		$this->setOption( 'business_timezone', 'Pacific/Kiritimati' );
		$this->booking( 'ana@example.com', '-1' );

		$today = ( new \DateTimeImmutable( 'now', new \DateTimeZone( 'Pacific/Kiritimati' ) ) )->format( 'Y-m-d' );

		$this->assertSame( $today, $this->clients()['meta']['today'] );
		$this->assertSame( $today, $this->profile( 'ana@example.com' )['today'] );
	}

	// ── Validator and access ───────────────────────────────────────────────

	public function test_invalid_parameters_are_422(): void {
		$this->actAsAdmin();
		$bad = [
			[ 'per_page' => 0 ],
			[ 'per_page' => 101 ],
			[ 'sort' => 'email;DROP' ],
			[ 'filter' => 'vip' ],
			[ 'direction' => 'up' ],
			[ 'page' => 0 ],
			[ 'search' => str_repeat( 'a', 101 ) ],
		];

		foreach ( $bad as $query ) {
			$response = $this->dispatch( 'GET', '/clients', $query );
			$this->assertSame( 422, $response->get_status(), wp_json_encode( $query ) );
			$this->assertArrayNotHasKey( 'data', (array) $response->get_data() );
		}
		$this->assertSame( 422, $this->dispatch( 'GET', '/clients/export', [ 'filter' => 'vip' ] )->get_status() );
		$this->assertSame( 422, $this->dispatch( 'GET', '/clients/profile' )->get_status() );
	}

	public function test_anonymous_and_subscribers_are_refused(): void {
		$this->booking( 'ana@example.com', '-1' );

		foreach ( [ 0, self::factory()->user->create( [ 'role' => 'subscriber' ] ) ] as $user ) {
			wp_set_current_user( $user );
			foreach ( [ '/clients', '/clients/profile', '/clients/export' ] as $route ) {
				$response = $this->dispatch( 'GET', $route, [ 'email' => 'ana@example.com' ] );

				$this->assertContains( $response->get_status(), [ 401, 403 ], $route );
				$this->assertArrayNotHasKey( 'success', (array) $response->get_data() );
			}
		}
	}

	public function test_old_history_route_is_gone_and_new_routes_exist(): void {
		$this->actAsAdmin();
		$routes = rest_get_server()->get_routes();

		$this->assertArrayNotHasKey( '/solo-booking/v1/clients/bookings', $routes );
		$this->assertArrayHasKey( '/solo-booking/v1/clients/export', $routes );
		$this->assertArrayHasKey( '/solo-booking/v1/clients/profile', $routes );
		$this->assertSame( 404, $this->dispatch( 'GET', '/clients/bookings', [ 'email' => 'a@example.com' ] )->get_status() );
	}

	// ── Profile ─────────────────────────────────────────────────────────────

	public function test_profile_matches_email_case_insensitively_newest_first(): void {
		$old = $this->booking( 'ana@example.com', '-10', [ 'paid_amount' => 1500 ] );
		$new = $this->booking( 'Ana@Example.com', '-2', [ 'name' => 'Ana New' ] );
		$this->booking( 'bob@example.com', '-1' );

		$data = $this->profile( 'ANA@example.com' );

		$this->assertSame( [ $new->id, $old->id ], array_map( static fn( $b ) => $b['id'], $data['bookings'] ) );
		$this->assertSame( 'Ana New', $data['client']['name'] );
		$this->assertSame( 2, $data['client']['bookings_count'] );
		$this->assertSame( 1500, $data['client']['total_paid'] );
		$this->assertFalse( $data['truncated'] );
		$this->assertArrayHasKey( 'payment', $data['bookings'][0] );
		$this->assertNotSame( '', $data['bookings'][0]['service_name'] );
	}

	public function test_profile_upcoming_flags(): void {
		$soon      = $this->bookingAt( 'ana@example.com', '+1 hour' );
		$yesterday = $this->booking( 'ana@example.com', '-1' );
		$cancelled = $this->booking( 'ana@example.com', '1', [ 'status' => BookingStatus::CANCELLED ] );

		$flags = [];
		foreach ( $this->profile( 'ana@example.com' )['bookings'] as $booking ) {
			$flags[ $booking['id'] ] = $booking['upcoming'];
		}

		$this->assertTrue( $flags[ $soon->id ] );
		$this->assertFalse( $flags[ $yesterday->id ] );
		$this->assertFalse( $flags[ $cancelled->id ] );
	}

	public function test_rebook_service_prefers_last_past_then_next_then_newest(): void {
		$strategy  = $this->createBookingType( [ 'name' => 'Strategy session' ] );
		$discovery = $this->createBookingType( [ 'name' => 'Discovery call' ] );
		$review    = $this->createBookingType( [ 'name' => 'Review' ] );

		$this->booking( 'ana@example.com', '-5', [ 'booking_type_id' => $strategy->id ] );
		$this->booking(
			'ana@example.com',
			'-1',
			[
				'booking_type_id' => $discovery->id,
				'status'          => BookingStatus::CANCELLED,
			]
		);
		$this->assertSame( $strategy->id, $this->profile( 'ana@example.com' )['client']['rebook_booking_type_id'] );

		$this->booking( 'bob@example.com', '9', [ 'booking_type_id' => $review->id ] );
		$this->booking( 'bob@example.com', '3', [ 'booking_type_id' => $discovery->id ] );
		$this->assertSame( $discovery->id, $this->profile( 'bob@example.com' )['client']['rebook_booking_type_id'] );

		$this->booking(
			'cy@example.com',
			'-3',
			[
				'booking_type_id' => $strategy->id,
				'status'          => BookingStatus::REJECTED,
			]
		);
		$this->booking(
			'cy@example.com',
			'-9',
			[
				'booking_type_id' => $review->id,
				'status'          => BookingStatus::CANCELLED,
			]
		);
		$this->assertSame( $review->id, $this->profile( 'cy@example.com' )['client']['rebook_booking_type_id'] );
	}

	public function test_profile_of_unknown_or_expired_only_client_is_404(): void {
		$this->booking( 'ghost@example.com', '-2', [ 'status' => BookingStatus::EXPIRED ] );
		$this->actAsAdmin();

		$this->assertSame( 404, $this->dispatch( 'GET', '/clients/profile', [ 'email' => 'ghost@example.com' ] )->get_status() );
		$this->assertSame( 404, $this->dispatch( 'GET', '/clients/profile', [ 'email' => 'nobody@example.com' ] )->get_status() );
	}

	public function test_profile_history_is_capped(): void {
		$type = $this->createBookingType();
		for ( $i = 0; $i <= ClientService::HISTORY_LIMIT; $i++ ) {
			$this->booking( 'ana@example.com', (string) ( -1 - $i ), [ 'booking_type_id' => $type->id ] );
		}

		$data = $this->profile( 'ana@example.com' );

		$this->assertCount( ClientService::HISTORY_LIMIT, $data['bookings'] );
		$this->assertTrue( $data['truncated'] );
		$this->assertSame( ClientService::HISTORY_LIMIT + 1, $data['client']['bookings_count'] );
	}
}
