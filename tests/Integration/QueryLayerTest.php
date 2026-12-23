<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use BadMethodCallException;
use Exception;
use InvalidArgumentException;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\Core\Database\QueryBuilder;

class QueryLayerTest extends IntegrationTestCase {

	private int $seq = 0;

	private function booking( BookingType $type, array $overrides = [] ): Booking {
		$date = $overrides['date'] ?? $this->futureDate( 3 );
		unset( $overrides['date'] );
		++$this->seq;

		return Booking::create(
			array_merge(
				[
					'booking_type_id' => $type->id,
					'name'            => 'Ana',
					'phone'           => '555-0100',
					'email'           => 'ana@example.com',
					'start_local'     => "$date 10:00:00",
					'end_local'       => "$date 11:00:00",
					'start_utc'       => "$date 10:00:00",
					'end_utc'         => "$date 11:00:00",
					'business_tz'     => 'UTC',
					'amount'          => 5000,
					'paid_amount'     => 0,
					'status'          => BookingStatus::APPROVED,
				],
				$overrides
			)
		);
	}

	private function sql( QueryBuilder $builder ): string {
		return str_replace( $GLOBALS['wpdb']->prefix, '', $builder->toSql() );
	}

	private function ids( array $models ): array {
		return array_map( static fn ( $model ) => $model->id, $models );
	}

	/* ----- scopes ----- */

	public function test_scopes_chain_after_other_conditions_and_work_statically(): void {
		$type = $this->createBookingType();
		$ana  = $this->booking( $type );
		$this->booking( $type, [ 'status' => BookingStatus::CANCELLED ] );
		$this->booking( $type, [ 'name' => 'Ben' ] );

		$this->assertSame( [ $ana->id ], $this->ids( Booking::query()->where( 'name', 'Ana' )->holdingSlot()->get() ) );
		$this->assertSame( Booking::query()->holdingSlot()->count(), Booking::holdingSlot()->count() );
		$this->assertSame( 2, Booking::holdingSlot()->count() );
	}

	public function test_unknown_method_throws_before_any_sql(): void {
		global $wpdb;
		$wpdb->last_query = 'none';

		try {
			Booking::query()->nope();
			$this->fail( 'Expected BadMethodCallException' );
		} catch ( BadMethodCallException $e ) {
			$this->assertStringNotContainsString( 'sb_bookings', $wpdb->last_query );
		}
	}

	public function test_scope_on_an_unbound_builder_is_unknown(): void {
		$this->expectException( BadMethodCallException::class );

		QueryBuilder::query()->table( 'sb_options' )->holdingSlot();
	}

	/* ----- when ----- */

	public function test_when_skips_or_applies_a_condition(): void {
		$builder = static function ( string $status ): QueryBuilder {
			return Booking::query()->when( '' !== $status, static fn ( $q ) => $q->where( 'status', $status ) );
		};

		$this->assertStringNotContainsString( 'WHERE', $this->sql( $builder( '' ) ) );
		$this->assertStringContainsString( "status = 'approved'", $this->sql( $builder( 'approved' ) ) );

		$type = $this->createBookingType();
		$this->booking( $type );
		$this->booking( $type, [ 'status' => BookingStatus::PENDING ] );
		$this->assertSame( 1, $builder( 'approved' )->count() );
		$this->assertSame( 2, $builder( '' )->count() );
	}

	public function test_when_else_branch(): void {
		$sql = $this->sql( Booking::query()->when( false, static fn ( $q ) => $q->where( 'id', 1 ), static fn ( $q ) => $q->where( 'id', 2 ) ) );

		$this->assertStringContainsString( 'id = 2', $sql );
	}

	/* ----- groups and search ----- */

	public function test_search_is_grouped_and_cannot_escape_other_filters(): void {
		$type = $this->createBookingType();
		$ok   = $this->booking(
			$type,
			[
				'name'  => 'Ana',
				'email' => 'x@example.com',
				'phone' => '1',
			]
		);
		$this->booking(
			$type,
			[
				'name'   => 'Ana',
				'status' => BookingStatus::PENDING,
			]
		);
		$byEmail = $this->booking(
			$type,
			[
				'name'  => 'Zed',
				'email' => 'ana@elsewhere.com',
			]
		);

		$query = Booking::query()->where( 'status', 'approved' )->search( [ 'name', 'email', 'phone' ], 'ana' );

		$this->assertMatchesRegularExpression( "/status = 'approved' AND \\(\\(name LIKE .*\\) OR \\(email LIKE .*\\) OR \\(phone LIKE .*\\)\\)/", $this->sql( $query ) );
		$this->assertEqualsCanonicalizing( [ $ok->id, $byEmail->id ], $this->ids( $query->get() ) );
	}

	public function test_search_escapes_wildcards_and_ignores_blank_terms(): void {
		$type    = $this->createBookingType();
		$literal = $this->booking( $type, [ 'name' => 'Sale 100% off' ] );
		$this->booking( $type, [ 'name' => 'Sale 1000 off' ] );

		$this->assertSame( [ $literal->id ], $this->ids( Booking::query()->search( [ 'name' ], '100%' )->get() ) );
		$this->assertStringNotContainsString( 'WHERE', $this->sql( Booking::query()->search( [ 'name' ], '  ' ) ) );
	}

	public function test_search_rejects_unsafe_columns(): void {
		$this->expectException( Exception::class );

		Booking::query()->search( [ 'name; DROP TABLE x' ], 'a' )->toSql();
	}

	public function test_nested_and_or_groups(): void {
		$type = $this->createBookingType();
		$a    = $this->booking(
			$type,
			[
				'name'   => 'A',
				'status' => BookingStatus::PENDING,
			]
		);
		$b    = $this->booking(
			$type,
			[
				'name'   => 'B',
				'status' => BookingStatus::CANCELLED,
			]
		);
		$this->booking(
			$type,
			[
				'name'   => 'C',
				'status' => BookingStatus::PENDING,
			]
		);

		$found = Booking::query()
			->where( 'status', 'pending' )
			->whereGroup(
				static function ( $group ) {
					$group->orWhere( 'name', 'A' )->orWhereGroup( static fn ( $inner ) => $inner->where( 'name', 'B' )->where( 'status', 'pending' ) );
				}
			)
			->get();

		$this->assertSame( [ $a->id ], $this->ids( $found ) );

		$either = Booking::query()->where( 'name', 'A' )->orWhereGroup( static fn ( $g ) => $g->where( 'name', 'B' ) )->get();
		$this->assertEqualsCanonicalizing( [ $a->id, $b->id ], $this->ids( $either ) );
	}

	public function test_empty_group_is_dropped_and_group_scopes_a_write(): void {
		$type = $this->createBookingType();
		$this->booking( $type );

		$this->assertStringNotContainsString( 'WHERE', $this->sql( Booking::query()->whereGroup( static function () {} ) ) );

		$this->assertSame( 1, Booking::query()->whereGroup( static fn ( $g ) => $g->where( 'name', 'Ana' ) )->update( [ 'name' => 'Anna' ] ) );

		$this->expectException( Exception::class );
		Booking::query()->whereGroup( static function () {} )->delete();
	}

	/* ----- ranges ----- */

	public function test_where_range_is_half_open(): void {
		$type = $this->createBookingType();
		$in   = $this->booking( $type, [ 'start_utc' => '2026-05-01 00:00:00' ] );
		$this->booking( $type, [ 'start_utc' => '2026-05-02 00:00:00' ] );
		$this->booking( $type, [ 'start_utc' => '2026-04-30 23:59:59' ] );

		$found = Booking::query()->whereRange( 'start_utc', '2026-05-01 00:00:00', '2026-05-02 00:00:00' )->get();

		$this->assertSame( [ $in->id ], $this->ids( $found ) );
	}

	/* ----- sorting ----- */

	public function test_sort_by_maps_whitelisted_keys_with_a_tie_break(): void {
		$sql = $this->sql( Booking::query()->sortBy( 'client', 'DESC' ) );

		$this->assertStringEndsWith( 'ORDER BY name DESC, id DESC;', $sql );
		$this->assertStringEndsWith( 'ORDER BY name ASC, id ASC;', $this->sql( Booking::query()->sortBy( 'client', 'sideways' ) ) );
	}

	public function test_sort_by_ignores_unknown_and_hostile_keys(): void {
		foreach ( [ 'password', 'name; DROP TABLE x', '', null ] as $key ) {
			$this->assertStringNotContainsString( 'ORDER BY', $this->sql( Booking::query()->sortBy( $key ) ) );
		}

		$this->assertStringNotContainsString( 'ORDER BY', $this->sql( QueryBuilder::query()->table( 'sb_options' )->sortBy( 'name' ) ) );
	}

	public function test_sort_by_with_explicit_whitelist_has_no_tie_break(): void {
		$sql = $this->sql( Booking::query()->sortBy( 'bookings', 'desc', [ 'bookings' => 'bookings_count' ] ) );

		$this->assertStringEndsWith( 'ORDER BY bookings_count DESC;', $sql );
	}

	public function test_sorted_pages_never_repeat_or_skip_rows(): void {
		$type = $this->createBookingType();
		for ( $i = 0; $i < 10; $i++ ) {
			$this->booking( $type );
		}

		$seen = [];
		foreach ( [ 1, 2, 3 ] as $page ) {
			$seen = array_merge( $seen, $this->ids( Booking::query()->sortBy( 'status' )->paginate( $page, 4 )['results'] ) );
		}

		$this->assertCount( 10, array_unique( $seen ) );
	}

	/* ----- pagination, chunks ----- */

	public function test_paginate_total_is_the_full_filtered_match(): void {
		$type = $this->createBookingType();
		for ( $i = 0; $i < 23; $i++ ) {
			$this->booking( $type );
		}
		$this->booking( $type, [ 'status' => BookingStatus::CANCELLED ] );

		$page = Booking::query()->status( 'approved' )->paginate( 3, 10 );

		$this->assertSame( 23, $page['total'] );
		$this->assertSame( 3, $page['count'] );
		$this->assertFalse( $page['has_more'] );
	}

	public function test_paginate_ignores_a_limit_set_earlier(): void {
		$type = $this->createBookingType();
		for ( $i = 0; $i < 5; $i++ ) {
			$this->booking( $type );
		}

		$page = Booking::query()->limit( 2 )->offset( 3 )->paginate( 1, 10 );

		$this->assertSame( 5, $page['total'] );
		$this->assertCount( 5, $page['results'] );
	}

	public function test_grouped_count_and_paginate_count_groups(): void {
		$type = $this->createBookingType();
		foreach ( [ 'a@x.com', 'a@x.com', 'a@x.com', 'b@x.com', 'b@x.com', 'c@x.com', 'c@x.com' ] as $email ) {
			$this->booking( $type, [ 'email' => $email ] );
		}
		$grouped = static fn () => Booking::query()->selectRaw( 'email AS client_key, COUNT(*) AS bookings_count' )->groupBy( 'client_key' );

		$this->assertSame( 3, $grouped()->count() );
		$this->assertTrue( $grouped()->exists() );

		$page = $grouped()->orderBy( 'client_key', 'ASC' )->paginate( 1, 2 );
		$this->assertSame( 3, $page['total'] );
		$this->assertCount( 2, $page['results'] );
		$this->assertSame( 3, (int) $page['results'][0]->bookings_count );
	}

	public function test_chunk_walks_the_same_query_in_order_and_can_stop(): void {
		$type = $this->createBookingType();
		for ( $i = 0; $i < 23; $i++ ) {
			$this->booking( $type );
		}
		$this->booking( $type, [ 'status' => BookingStatus::CANCELLED ] );
		$query = Booking::query()->status( 'approved' )->with( 'bookingType' )->sortBy( 'client', 'desc' );

		$sizes = [];
		$ids   = [];
		$query->chunk(
			10,
			function ( array $rows, int $page ) use ( &$sizes, &$ids ) {
				$sizes[ $page ] = count( $rows );
				$ids            = array_merge( $ids, $this->ids( $rows ) );
				$this->assertSame( 'Consultation', $rows[0]->bookingType->name );
			}
		);

		$this->assertSame(
			[
				1 => 10,
				2 => 10,
				3 => 3,
			],
			$sizes
		);
		$this->assertSame( $this->ids( $query->get() ), $ids );

		$calls = 0;
		$query->chunk(
			10,
			function () use ( &$calls ) {
				++$calls;

				return false;
			}
		);
		$this->assertSame( 1, $calls );
	}

	public function test_chunk_defaults_to_id_order(): void {
		$type = $this->createBookingType();
		$a    = $this->booking( $type );
		$b    = $this->booking( $type );
		$seen = [];

		Booking::query()->chunk(
			1,
			function ( array $rows ) use ( &$seen ) {
				$seen[] = $rows[0]->id;
			}
		);

		$this->assertSame( [ $a->id, $b->id ], $seen );
	}

	public function test_chunk_in_id_order_does_not_skip_rows_deleted_during_iteration(): void {
		$type = $this->createBookingType();
		$all  = [];
		for ( $i = 0; $i < 5; $i++ ) {
			$all[] = $this->booking( $type )->id;
		}

		$seen = [];
		Booking::query()->orderBy( 'id', 'ASC' )->chunk(
			2,
			function ( array $rows ) use ( &$seen ) {
				foreach ( $rows as $row ) {
					$seen[] = $row->id;
					Booking::query()->where( 'id', $row->id )->delete();
				}
			}
		);

		$this->assertSame( $all, $seen );
	}

	public function test_chunk_with_a_non_unique_custom_order_sees_each_row_once(): void {
		$type = $this->createBookingType();
		for ( $i = 0; $i < 10; $i++ ) {
			$this->booking( $type );
		}

		$seen = [];
		Booking::query()->sortBy( 'status' )->chunk(
			4,
			function ( array $rows ) use ( &$seen ) {
				$seen = array_merge( $seen, $this->ids( $rows ) );
			}
		);

		$this->assertCount( 10, array_unique( $seen ) );
		$this->assertCount( 10, $seen );
	}

	public function test_chunk_refuses_a_query_with_limit_or_offset(): void {
		$calls = 0;

		foreach ( [ Booking::query()->limit( 3 ), Booking::query()->offset( 1 ) ] as $query ) {
			try {
				$query->chunk(
					2,
					function () use ( &$calls ) {
						++$calls;
					}
				);
				$this->fail( 'Expected an exception' );
			} catch ( Exception $e ) {
				$this->assertSame( 0, $calls );
			}
		}
	}

	/* ----- relation counts ----- */

	public function test_having_on_a_relation_count_works_without_group_by(): void {
		$a = $this->createBookingType( [ 'name' => 'A' ] );
		$this->createBookingType( [ 'name' => 'B' ] );
		$this->booking( $a );
		$query = static fn () => BookingType::query()->withCount( 'bookings' )->having( 'bookings_count', '>', 0 );

		$this->assertSame( 1, $query()->count() );
		$page = $query()->paginate( 1, 10 );
		$this->assertSame( 1, $page['total'] );
		$this->assertCount( 1, $page['results'] );
		$this->assertSame( $a->id, $page['results'][0]->id );
	}

	public function test_only_with_count_aliases_are_cast_to_int(): void {
		$type = $this->createBookingType();
		$this->booking( $type );

		$row = Booking::query()->selectRaw( 'COUNT(*) AS other_count' )->first();

		$this->assertSame( '1', (string) $row->other_count );
		$this->assertNotSame( 1, $row->other_count );
	}

	public function test_group_by_validates_identifiers(): void {
		$this->expectException( Exception::class );

		Booking::query()->groupBy( 'name; DROP TABLE x' );
	}

	public function test_with_count_adds_integer_counts_in_one_query(): void {
		global $wpdb;
		$a = $this->createBookingType( [ 'name' => 'A' ] );
		$b = $this->createBookingType( [ 'name' => 'B' ] );
		$this->booking( $a );
		$this->booking( $a, [ 'status' => BookingStatus::EXPIRED ] );

		$before = $wpdb->num_queries;
		$types  = BookingType::query()->withCount( 'bookings' )->orderBy( 'id', 'ASC' )->get();

		$this->assertSame( 1, $wpdb->num_queries - $before );
		$this->assertSame( 2, $types[0]->bookings_count );
		$this->assertSame( 0, $types[1]->bookings_count );
		$this->assertSame( 2, $types[0]->toArray()['bookings_count'] );
		$this->assertSame( $b->id, $types[1]->id );
	}

	public function test_with_count_honours_a_constraint_and_paginates(): void {
		$a = $this->createBookingType( [ 'name' => 'A' ] );
		$this->createBookingType( [ 'name' => 'B' ] );
		$this->booking( $a );
		$this->booking( $a, [ 'status' => BookingStatus::EXPIRED ] );

		$page = BookingType::query()->withCount( 'bookings', static fn ( $q ) => $q->holdingSlot() )->orderBy( 'id', 'ASC' )->paginate( 1, 10 );

		$this->assertSame( 2, $page['total'] );
		$this->assertSame( 1, $page['results'][0]->bookings_count );
		$this->assertSame( 0, $page['results'][1]->bookings_count );
	}

	public function test_where_has_and_where_doesnt_have(): void {
		$a = $this->createBookingType( [ 'name' => 'A' ] );
		$b = $this->createBookingType( [ 'name' => 'B' ] );
		$this->booking( $a );

		$this->assertSame( [ $a->id ], $this->ids( BookingType::query()->whereHas( 'bookings' )->get() ) );
		$this->assertSame( [ $b->id ], $this->ids( BookingType::query()->whereDoesntHave( 'bookings' )->get() ) );
		$this->assertSame( [], $this->ids( BookingType::query()->whereHas( 'bookings', static fn ( $q ) => $q->where( 'status', 'rejected' ) )->get() ) );
	}

	public function test_relation_helpers_reject_unknown_and_non_has_many_relations(): void {
		foreach ( [ 'nope', 'bookingType' ] as $relation ) {
			try {
				Booking::query()->withCount( $relation );
				$this->fail( "Expected InvalidArgumentException for {$relation}" );
			} catch ( InvalidArgumentException $e ) {
				$this->assertStringContainsString( $relation, $e->getMessage() );
			}
		}
	}

	/* ----- aggregates ----- */

	public function test_having_filters_groups_and_null_means_is_null(): void {
		$type = $this->createBookingType();
		$this->booking( $type, [ 'email' => 'a@x.com' ] );
		$this->booking( $type, [ 'email' => 'a@x.com' ] );
		$this->booking(
			$type,
			[
				'email'            => 'b@x.com',
				'reminder_sent_at' => '2026-01-01 00:00:00',
			]
		);
		$groups = static fn () => Booking::query()->selectRaw( 'email AS client_key, COUNT(*) AS n, MAX(reminder_sent_at) AS reminded' )->groupBy( 'client_key' );

		$this->assertSame( [ 'a@x.com' ], array_map( static fn ( $g ) => $g->client_key, $groups()->having( 'n', '>=', 2 )->get() ) );
		$this->assertSame( [ 'a@x.com' ], array_map( static fn ( $g ) => $g->client_key, $groups()->having( 'reminded', null )->get() ) );
		$this->assertSame( [ 'b@x.com' ], array_map( static fn ( $g ) => $g->client_key, $groups()->having( 'reminded', '!=', null )->get() ) );
	}

	public function test_select_where_and_having_values_bind_in_sql_order(): void {
		$type = $this->createBookingType();
		$this->booking(
			$type,
			[
				'email'  => 'a@x.com',
				'status' => BookingStatus::APPROVED,
			]
		);
		$this->booking(
			$type,
			[
				'email'  => 'a@x.com',
				'status' => BookingStatus::APPROVED,
			]
		);
		$this->booking(
			$type,
			[
				'email'  => 'a@x.com',
				'status' => BookingStatus::PENDING,
			]
		);
		$this->booking(
			$type,
			[
				'email'  => 'b@x.com',
				'status' => BookingStatus::APPROVED,
			]
		);
		$this->booking(
			$type,
			[
				'email'  => 'c@x.com',
				'status' => BookingStatus::CANCELLED,
			]
		);

		$rows = Booking::query()
			->selectRaw( 'email AS client_key' )
			->selectRaw( 'SUM(status = %s) AS approved_count', [ BookingStatus::APPROVED ] )
			->where( 'status', '!=', BookingStatus::CANCELLED )
			->groupBy( 'client_key' )
			->having( 'approved_count', '>=', 2 )
			->get();

		$this->assertCount( 1, $rows );
		$this->assertSame( 'a@x.com', $rows[0]->client_key );
		$this->assertSame( 2, (int) $rows[0]->approved_count );
	}

	public function test_having_rejects_unsafe_aliases(): void {
		$this->expectException( Exception::class );

		Booking::query()->having( 'n; --', '>', 1 );
	}

	/* ----- model scopes ----- */

	public function test_matching_and_status_scopes_combine(): void {
		$massage = $this->createBookingType( [ 'name' => 'Massage' ] );
		$other   = $this->createBookingType( [ 'name' => 'Other' ] );
		$byType  = $this->booking(
			$massage,
			[
				'name'  => 'Zed',
				'email' => 'z@x.com',
			]
		);
		$byName  = $this->booking(
			$other,
			[
				'name'  => 'Massimo',
				'email' => 'm@x.com',
			]
		);
		$this->booking(
			$massage,
			[
				'name'   => 'Pending Pat',
				'status' => BookingStatus::PENDING,
			]
		);

		$found = Booking::query()->status( 'approved' )->matching( 'mass' )->paginate();

		$this->assertEqualsCanonicalizing( [ $byType->id, $byName->id ], $this->ids( $found['results'] ) );
		$this->assertSame( 2, $found['total'] );
		$this->assertSame( 3, Booking::query()->status( 'all' )->matching( '  ' )->count() );
		$this->assertCount( 3, Booking::search( 'mass' ) );
	}

	public function test_clients_scope_supports_returning_and_no_next_booking_filters(): void {
		$type = $this->createBookingType();
		$this->booking(
			$type,
			[
				'email' => 'ana@x.com',
				'name'  => 'Ana',
				'date'  => gmdate( 'Y-m-d', strtotime( '-5 days' ) ),
			]
		);
		$this->booking(
			$type,
			[
				'email' => 'ANA@x.com',
				'name'  => 'Ana',
				'date'  => $this->futureDate( 4 ),
			]
		);
		$this->booking(
			$type,
			[
				'email' => 'ben@x.com',
				'name'  => 'Ben',
				'date'  => gmdate( 'Y-m-d', strtotime( '-3 days' ) ),
			]
		);
		$this->booking(
			$type,
			[
				'email'  => 'ben@x.com',
				'name'   => 'Ben',
				'date'   => gmdate( 'Y-m-d', strtotime( '-2 days' ) ),
				'status' => BookingStatus::CANCELLED,
			]
		);

		$returning = Booking::query()->clients()->having( 'confirmed_count', '>=', 2 )->paginate();
		$this->assertSame( 1, $returning['total'] );
		$this->assertSame( 'ana@x.com', $returning['results'][0]->client_key );

		$noNext = Booking::query()->clients()->having( 'next_booking', null )->paginate();
		$this->assertSame( 1, $noNext['total'] );
		$this->assertSame( 'ben@x.com', $noNext['results'][0]->client_key );
	}

	public function test_offered_scope_still_works_statically(): void {
		$this->createBookingType( [ 'name' => 'Live' ] );
		$this->createBookingType(
			[
				'name'   => 'Archived',
				'active' => false,
			]
		);

		$this->assertSame( [ 'Live' ], array_map( static fn ( $t ) => $t->name, BookingType::offered()->get() ) );
	}

	/* ----- hasOne ----- */

	public function test_has_one_eager_loads_the_first_booking_or_null_in_one_extra_query(): void {
		global $wpdb;
		$type     = $this->createBookingType();
		$payments = [];
		for ( $i = 0; $i < 3; $i++ ) {
			$payments[] = Payment::create(
				[
					'amount' => 100,
					'method' => 'cash',
					'status' => 'pending',
				]
			);
		}
		$first = $this->booking(
			$type,
			[
				'payment_id' => $payments[0]->id,
				'name'       => 'First',
			]
		);
		$this->booking(
			$type,
			[
				'payment_id' => $payments[0]->id,
				'name'       => 'Second',
			]
		);
		$this->booking(
			$type,
			[
				'payment_id' => $payments[1]->id,
				'name'       => 'Other',
			]
		);

		$before = $wpdb->num_queries;
		$loaded = Payment::query()->with( 'booking' )->orderBy( 'id', 'ASC' )->get();

		$this->assertSame( 2, $wpdb->num_queries - $before );
		$this->assertSame( $first->id, $loaded[0]->booking->id );
		$this->assertSame( 'Other', $loaded[1]->booking->name );
		$this->assertNull( $loaded[2]->booking );
		$this->assertNull( $loaded[2]->toArray()['booking'] );
		$this->assertSame( 'First', Payment::find( $payments[0]->id )->booking->name, 'lazy load on first access' );
	}

	public function test_where_has_over_has_one_and_with_count_refuses_it(): void {
		$type = $this->createBookingType();
		$live = Payment::create(
			[
				'amount' => 100,
				'method' => 'cash',
				'status' => 'pending',
			]
		);
		$gone = Payment::create(
			[
				'amount' => 100,
				'method' => 'cash',
				'status' => 'pending',
			]
		);
		$this->booking( $type, [ 'payment_id' => $live->id ] );
		$this->booking(
			$type,
			[
				'payment_id' => $gone->id,
				'status'     => BookingStatus::CANCELLED,
			]
		);

		$this->assertSame( [ $live->id ], $this->ids( Payment::query()->whereHas( 'booking', static fn ( $q ) => $q->holdingSlot() )->get() ) );
		$this->assertSame( [ $gone->id ], $this->ids( Payment::query()->whereDoesntHave( 'booking', static fn ( $q ) => $q->holdingSlot() )->get() ) );

		$this->expectException( InvalidArgumentException::class );
		Payment::query()->withCount( 'booking' );
	}
}
