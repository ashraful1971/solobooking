<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use BadMethodCallException;
use Exception;
use InvalidArgumentException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\Core\QueryBuilder;
use Techimium\SoloBooking\Enums\BookingStatus;

class QueryLayerTest extends IntegrationTestCase {

	private int $seq = 0;

	private function booking( BookingType $type, array $overrides = array() ): Booking {
		$date = $overrides['date'] ?? $this->futureDate( 3 );
		unset( $overrides['date'] );
		++$this->seq;

		return Booking::create(
			array_merge(
				array(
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
				),
				$overrides
			)
		);
	}

	private function sql( QueryBuilder $builder ): string {
		return str_replace( $GLOBALS['wpdb']->prefix, '', $builder->to_sql() );
	}

	private function ids( array $models ): array {
		return array_map( static fn ( $model ) => $model->id, $models );
	}

	/* ----- scopes ----- */

	public function test_scopes_chain_after_other_conditions_and_work_statically(): void {
		$type = $this->createBookingType();
		$ana  = $this->booking( $type );
		$this->booking( $type, array( 'status' => BookingStatus::CANCELLED ) );
		$this->booking( $type, array( 'name' => 'Ben' ) );

		$this->assertSame( array( $ana->id ), $this->ids( Booking::query()->where( 'name', 'Ana' )->holdingSlot()->get() ) );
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
		$this->booking( $type, array( 'status' => BookingStatus::PENDING ) );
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
		$ok   = $this->booking( $type, array( 'name' => 'Ana', 'email' => 'x@example.com', 'phone' => '1' ) );
		$this->booking( $type, array( 'name' => 'Ana', 'status' => BookingStatus::PENDING ) );
		$byEmail = $this->booking( $type, array( 'name' => 'Zed', 'email' => 'ana@elsewhere.com' ) );

		$query = Booking::query()->where( 'status', 'approved' )->search( array( 'name', 'email', 'phone' ), 'ana' );

		$this->assertMatchesRegularExpression( "/status = 'approved' AND \\(\\(name LIKE .*\\) OR \\(email LIKE .*\\) OR \\(phone LIKE .*\\)\\)/", $this->sql( $query ) );
		$this->assertEqualsCanonicalizing( array( $ok->id, $byEmail->id ), $this->ids( $query->get() ) );
	}

	public function test_search_escapes_wildcards_and_ignores_blank_terms(): void {
		$type    = $this->createBookingType();
		$literal = $this->booking( $type, array( 'name' => 'Sale 100% off' ) );
		$this->booking( $type, array( 'name' => 'Sale 1000 off' ) );

		$this->assertSame( array( $literal->id ), $this->ids( Booking::query()->search( array( 'name' ), '100%' )->get() ) );
		$this->assertStringNotContainsString( 'WHERE', $this->sql( Booking::query()->search( array( 'name' ), '  ' ) ) );
	}

	public function test_search_rejects_unsafe_columns(): void {
		$this->expectException( Exception::class );

		Booking::query()->search( array( 'name; DROP TABLE x' ), 'a' )->to_sql();
	}

	public function test_nested_and_or_groups(): void {
		$type = $this->createBookingType();
		$a    = $this->booking( $type, array( 'name' => 'A', 'status' => BookingStatus::PENDING ) );
		$b    = $this->booking( $type, array( 'name' => 'B', 'status' => BookingStatus::CANCELLED ) );
		$this->booking( $type, array( 'name' => 'C', 'status' => BookingStatus::PENDING ) );

		$found = Booking::query()
			->where( 'status', 'pending' )
			->where_group(
				static function ( $group ) {
					$group->or_where( 'name', 'A' )->or_where_group( static fn ( $inner ) => $inner->where( 'name', 'B' )->where( 'status', 'pending' ) );
				}
			)
			->get();

		$this->assertSame( array( $a->id ), $this->ids( $found ) );

		$either = Booking::query()->where( 'name', 'A' )->or_where_group( static fn ( $g ) => $g->where( 'name', 'B' ) )->get();
		$this->assertEqualsCanonicalizing( array( $a->id, $b->id ), $this->ids( $either ) );
	}

	public function test_empty_group_is_dropped_and_group_scopes_a_write(): void {
		$type = $this->createBookingType();
		$this->booking( $type );

		$this->assertStringNotContainsString( 'WHERE', $this->sql( Booking::query()->where_group( static function () {} ) ) );

		$this->assertSame( 1, Booking::query()->where_group( static fn ( $g ) => $g->where( 'name', 'Ana' ) )->update( array( 'name' => 'Anna' ) ) );

		$this->expectException( Exception::class );
		Booking::query()->where_group( static function () {} )->delete();
	}

	/* ----- ranges ----- */

	public function test_where_range_is_half_open(): void {
		$type = $this->createBookingType();
		$in   = $this->booking( $type, array( 'start_utc' => '2026-05-01 00:00:00' ) );
		$this->booking( $type, array( 'start_utc' => '2026-05-02 00:00:00' ) );
		$this->booking( $type, array( 'start_utc' => '2026-04-30 23:59:59' ) );

		$found = Booking::query()->where_range( 'start_utc', '2026-05-01 00:00:00', '2026-05-02 00:00:00' )->get();

		$this->assertSame( array( $in->id ), $this->ids( $found ) );
	}

	/* ----- sorting ----- */

	public function test_sort_by_maps_whitelisted_keys_with_a_tie_break(): void {
		$sql = $this->sql( Booking::query()->sort_by( 'client', 'DESC' ) );

		$this->assertStringEndsWith( 'ORDER BY name DESC, id DESC;', $sql );
		$this->assertStringEndsWith( 'ORDER BY name ASC, id ASC;', $this->sql( Booking::query()->sort_by( 'client', 'sideways' ) ) );
	}

	public function test_sort_by_ignores_unknown_and_hostile_keys(): void {
		foreach ( array( 'password', 'name; DROP TABLE x', '', null ) as $key ) {
			$this->assertStringNotContainsString( 'ORDER BY', $this->sql( Booking::query()->sort_by( $key ) ) );
		}

		$this->assertStringNotContainsString( 'ORDER BY', $this->sql( QueryBuilder::query()->table( 'sb_options' )->sort_by( 'name' ) ) );
	}

	public function test_sort_by_with_explicit_whitelist_has_no_tie_break(): void {
		$sql = $this->sql( Booking::query()->sort_by( 'bookings', 'desc', array( 'bookings' => 'bookings_count' ) ) );

		$this->assertStringEndsWith( 'ORDER BY bookings_count DESC;', $sql );
	}

	public function test_sorted_pages_never_repeat_or_skip_rows(): void {
		$type = $this->createBookingType();
		for ( $i = 0; $i < 10; $i++ ) {
			$this->booking( $type );
		}

		$seen = array();
		foreach ( array( 1, 2, 3 ) as $page ) {
			$seen = array_merge( $seen, $this->ids( Booking::query()->sort_by( 'status' )->paginate( $page, 4 )['results'] ) );
		}

		$this->assertCount( 10, array_unique( $seen ) );
	}

	public function test_order_by_nulls_last(): void {
		$type = $this->createBookingType();
		$a    = $this->booking( $type, array( 'reminder_sent_at' => null ) );
		$b    = $this->booking( $type, array( 'reminder_sent_at' => '2026-01-02 00:00:00' ) );
		$c    = $this->booking( $type, array( 'reminder_sent_at' => '2026-01-01 00:00:00' ) );

		$this->assertSame( array( $c->id, $b->id, $a->id ), $this->ids( Booking::query()->order_by_nulls_last( 'reminder_sent_at' )->get() ) );
		$this->assertSame( array( $b->id, $c->id, $a->id ), $this->ids( Booking::query()->order_by_nulls_last( 'reminder_sent_at', 'DESC' )->get() ) );
	}

	/* ----- pagination, chunks ----- */

	public function test_paginate_total_is_the_full_filtered_match(): void {
		$type = $this->createBookingType();
		for ( $i = 0; $i < 23; $i++ ) {
			$this->booking( $type );
		}
		$this->booking( $type, array( 'status' => BookingStatus::CANCELLED ) );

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
		foreach ( array( 'a@x.com', 'a@x.com', 'a@x.com', 'b@x.com', 'b@x.com', 'c@x.com', 'c@x.com' ) as $email ) {
			$this->booking( $type, array( 'email' => $email ) );
		}
		$grouped = static fn () => Booking::query()->select_raw( 'email AS client_key, COUNT(*) AS bookings_count' )->group_by( 'client_key' );

		$this->assertSame( 3, $grouped()->count() );
		$this->assertTrue( $grouped()->exists() );

		$page = $grouped()->order_by( 'client_key', 'ASC' )->paginate( 1, 2 );
		$this->assertSame( 3, $page['total'] );
		$this->assertCount( 2, $page['results'] );
		$this->assertSame( 3, (int) $page['results'][0]->bookings_count );
	}

	public function test_chunk_walks_the_same_query_in_order_and_can_stop(): void {
		$type = $this->createBookingType();
		for ( $i = 0; $i < 23; $i++ ) {
			$this->booking( $type );
		}
		$this->booking( $type, array( 'status' => BookingStatus::CANCELLED ) );
		$query = Booking::query()->status( 'approved' )->with( 'bookingType' )->sort_by( 'client', 'desc' );

		$sizes = array();
		$ids   = array();
		$query->chunk(
			10,
			function ( array $rows, int $page ) use ( &$sizes, &$ids ) {
				$sizes[ $page ] = count( $rows );
				$ids            = array_merge( $ids, $this->ids( $rows ) );
				$this->assertSame( 'Consultation', $rows[0]->bookingType->name );
			}
		);

		$this->assertSame( array( 1 => 10, 2 => 10, 3 => 3 ), $sizes );
		$this->assertSame( $this->ids( $query->get() ), $ids );

		$calls = 0;
		$query->chunk( 10, function () use ( &$calls ) {
			++$calls;

			return false;
		} );
		$this->assertSame( 1, $calls );
	}

	public function test_chunk_defaults_to_id_order(): void {
		$type = $this->createBookingType();
		$a    = $this->booking( $type );
		$b    = $this->booking( $type );
		$seen = array();

		Booking::query()->chunk( 1, function ( array $rows ) use ( &$seen ) {
			$seen[] = $rows[0]->id;
		} );

		$this->assertSame( array( $a->id, $b->id ), $seen );
	}

	public function test_chunk_in_id_order_does_not_skip_rows_deleted_during_iteration(): void {
		$type = $this->createBookingType();
		$all  = array();
		for ( $i = 0; $i < 5; $i++ ) {
			$all[] = $this->booking( $type )->id;
		}

		$seen = array();
		Booking::query()->order_by( 'id', 'ASC' )->chunk(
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

		$seen = array();
		Booking::query()->sort_by( 'status' )->chunk( 4, function ( array $rows ) use ( &$seen ) {
			$seen = array_merge( $seen, $this->ids( $rows ) );
		} );

		$this->assertCount( 10, array_unique( $seen ) );
		$this->assertCount( 10, $seen );
	}

	public function test_chunk_refuses_a_query_with_limit_or_offset(): void {
		$calls = 0;

		foreach ( array( Booking::query()->limit( 3 ), Booking::query()->offset( 1 ) ) as $query ) {
			try {
				$query->chunk( 2, function () use ( &$calls ) {
					++$calls;
				} );
				$this->fail( 'Expected an exception' );
			} catch ( Exception $e ) {
				$this->assertSame( 0, $calls );
			}
		}
	}

	/* ----- relation counts ----- */

	public function test_having_on_a_relation_count_works_without_group_by(): void {
		$a = $this->createBookingType( array( 'name' => 'A' ) );
		$this->createBookingType( array( 'name' => 'B' ) );
		$this->booking( $a );
		$query = static fn () => BookingType::query()->with_count( 'bookings' )->having( 'bookings_count', '>', 0 );

		$this->assertSame( 1, $query()->count() );
		$page = $query()->paginate( 1, 10 );
		$this->assertSame( 1, $page['total'] );
		$this->assertCount( 1, $page['results'] );
		$this->assertSame( $a->id, $page['results'][0]->id );
	}

	public function test_only_with_count_aliases_are_cast_to_int(): void {
		$type = $this->createBookingType();
		$this->booking( $type );

		$row = Booking::query()->select_raw( 'COUNT(*) AS other_count' )->first();

		$this->assertSame( '1', (string) $row->other_count );
		$this->assertNotSame( 1, $row->other_count );
	}

	public function test_group_by_validates_identifiers(): void {
		$this->expectException( Exception::class );

		Booking::query()->group_by( 'name; DROP TABLE x' );
	}

	public function test_with_count_adds_integer_counts_in_one_query(): void {
		global $wpdb;
		$a = $this->createBookingType( array( 'name' => 'A' ) );
		$b = $this->createBookingType( array( 'name' => 'B' ) );
		$this->booking( $a );
		$this->booking( $a, array( 'status' => BookingStatus::EXPIRED ) );

		$before = $wpdb->num_queries;
		$types  = BookingType::query()->with_count( 'bookings' )->order_by( 'id', 'ASC' )->get();

		$this->assertSame( 1, $wpdb->num_queries - $before );
		$this->assertSame( 2, $types[0]->bookings_count );
		$this->assertSame( 0, $types[1]->bookings_count );
		$this->assertSame( 2, $types[0]->toArray()['bookings_count'] );
		$this->assertSame( $b->id, $types[1]->id );
	}

	public function test_with_count_honours_a_constraint_and_paginates(): void {
		$a = $this->createBookingType( array( 'name' => 'A' ) );
		$this->createBookingType( array( 'name' => 'B' ) );
		$this->booking( $a );
		$this->booking( $a, array( 'status' => BookingStatus::EXPIRED ) );

		$page = BookingType::query()->with_count( 'bookings', static fn ( $q ) => $q->holdingSlot() )->order_by( 'id', 'ASC' )->paginate( 1, 10 );

		$this->assertSame( 2, $page['total'] );
		$this->assertSame( 1, $page['results'][0]->bookings_count );
		$this->assertSame( 0, $page['results'][1]->bookings_count );
	}

	public function test_where_has_and_where_doesnt_have(): void {
		$a = $this->createBookingType( array( 'name' => 'A' ) );
		$b = $this->createBookingType( array( 'name' => 'B' ) );
		$this->booking( $a );

		$this->assertSame( array( $a->id ), $this->ids( BookingType::query()->where_has( 'bookings' )->get() ) );
		$this->assertSame( array( $b->id ), $this->ids( BookingType::query()->where_doesnt_have( 'bookings' )->get() ) );
		$this->assertSame( array(), $this->ids( BookingType::query()->where_has( 'bookings', static fn ( $q ) => $q->where( 'status', 'rejected' ) )->get() ) );
	}

	public function test_relation_helpers_reject_unknown_and_non_has_many_relations(): void {
		foreach ( array( 'nope', 'bookingType' ) as $relation ) {
			try {
				Booking::query()->with_count( $relation );
				$this->fail( "Expected InvalidArgumentException for {$relation}" );
			} catch ( InvalidArgumentException $e ) {
				$this->assertStringContainsString( $relation, $e->getMessage() );
			}
		}
	}

	/* ----- aggregates ----- */

	public function test_sum_by_returns_integer_totals_per_group(): void {
		foreach ( array( array( 'stripe', 1000 ), array( 'stripe', 500 ), array( 'cash', 300 ) ) as $i => [ $method, $amount ] ) {
			Payment::create( array( 'amount' => $amount, 'method' => $method, 'transaction_id' => "tx{$i}", 'status' => 'completed' ) );
		}

		$sums = Payment::query()->sumBy( 'method', 'amount' );
		ksort( $sums );
		$this->assertSame( array( 'cash' => 300, 'stripe' => 1500 ), $sums );
		$this->assertSame( array( 'stripe' => 1500 ), Payment::query()->where( 'method', 'stripe' )->sumBy( 'method', 'amount' ) );
	}

	public function test_having_filters_groups_and_null_means_is_null(): void {
		$type = $this->createBookingType();
		$this->booking( $type, array( 'email' => 'a@x.com' ) );
		$this->booking( $type, array( 'email' => 'a@x.com' ) );
		$this->booking( $type, array( 'email' => 'b@x.com', 'reminder_sent_at' => '2026-01-01 00:00:00' ) );
		$groups = static fn () => Booking::query()->select_raw( 'email AS client_key, COUNT(*) AS n, MAX(reminder_sent_at) AS reminded' )->group_by( 'client_key' );

		$this->assertSame( array( 'a@x.com' ), array_map( static fn ( $g ) => $g->client_key, $groups()->having( 'n', '>=', 2 )->get() ) );
		$this->assertSame( array( 'a@x.com' ), array_map( static fn ( $g ) => $g->client_key, $groups()->having( 'reminded', null )->get() ) );
		$this->assertSame( array( 'b@x.com' ), array_map( static fn ( $g ) => $g->client_key, $groups()->having( 'reminded', '!=', null )->get() ) );
	}

	public function test_select_where_and_having_values_bind_in_sql_order(): void {
		$type = $this->createBookingType();
		$this->booking( $type, array( 'email' => 'a@x.com', 'status' => BookingStatus::APPROVED ) );
		$this->booking( $type, array( 'email' => 'a@x.com', 'status' => BookingStatus::APPROVED ) );
		$this->booking( $type, array( 'email' => 'a@x.com', 'status' => BookingStatus::PENDING ) );
		$this->booking( $type, array( 'email' => 'b@x.com', 'status' => BookingStatus::APPROVED ) );
		$this->booking( $type, array( 'email' => 'c@x.com', 'status' => BookingStatus::CANCELLED ) );

		$rows = Booking::query()
			->select_raw( 'email AS client_key' )
			->select_raw( 'SUM(status = %s) AS approved_count', array( BookingStatus::APPROVED ) )
			->where( 'status', '!=', BookingStatus::CANCELLED )
			->group_by( 'client_key' )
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
		$massage = $this->createBookingType( array( 'name' => 'Massage' ) );
		$other   = $this->createBookingType( array( 'name' => 'Other' ) );
		$byType  = $this->booking( $massage, array( 'name' => 'Zed', 'email' => 'z@x.com' ) );
		$byName  = $this->booking( $other, array( 'name' => 'Massimo', 'email' => 'm@x.com' ) );
		$this->booking( $massage, array( 'name' => 'Pending Pat', 'status' => BookingStatus::PENDING ) );

		$found = Booking::query()->status( 'approved' )->matching( 'mass' )->paginate();

		$this->assertEqualsCanonicalizing( array( $byType->id, $byName->id ), $this->ids( $found['results'] ) );
		$this->assertSame( 2, $found['total'] );
		$this->assertSame( 3, Booking::query()->status( 'all' )->matching( '  ' )->count() );
		$this->assertCount( 3, Booking::search( 'mass' ) );
	}

	public function test_clients_scope_supports_returning_and_no_next_booking_filters(): void {
		$type = $this->createBookingType();
		$this->booking( $type, array( 'email' => 'ana@x.com', 'name' => 'Ana', 'date' => gmdate( 'Y-m-d', strtotime( '-5 days' ) ) ) );
		$this->booking( $type, array( 'email' => 'ANA@x.com', 'name' => 'Ana', 'date' => $this->futureDate( 4 ) ) );
		$this->booking( $type, array( 'email' => 'ben@x.com', 'name' => 'Ben', 'date' => gmdate( 'Y-m-d', strtotime( '-3 days' ) ) ) );
		$this->booking( $type, array( 'email' => 'ben@x.com', 'name' => 'Ben', 'date' => gmdate( 'Y-m-d', strtotime( '-2 days' ) ), 'status' => BookingStatus::CANCELLED ) );

		$returning = Booking::query()->clients()->having( 'confirmed_count', '>=', 2 )->paginate();
		$this->assertSame( 1, $returning['total'] );
		$this->assertSame( 'ana@x.com', $returning['results'][0]->client_key );

		$noNext = Booking::query()->clients()->having( 'next_booking', null )->paginate();
		$this->assertSame( 1, $noNext['total'] );
		$this->assertSame( 'ben@x.com', $noNext['results'][0]->client_key );
	}

	public function test_offered_scope_still_works_statically(): void {
		$this->createBookingType( array( 'name' => 'Live' ) );
		$this->createBookingType( array( 'name' => 'Archived', 'active' => false ) );

		$this->assertSame( array( 'Live' ), array_map( static fn ( $t ) => $t->name, BookingType::offered()->get() ) );
	}

	/* ----- hasOne ----- */

	public function test_has_one_eager_loads_the_first_booking_or_null_in_one_extra_query(): void {
		global $wpdb;
		$type     = $this->createBookingType();
		$payments = array();
		for ( $i = 0; $i < 3; $i++ ) {
			$payments[] = Payment::create( array( 'amount' => 100, 'method' => 'cash', 'status' => 'pending' ) );
		}
		$first = $this->booking( $type, array( 'payment_id' => $payments[0]->id, 'name' => 'First' ) );
		$this->booking( $type, array( 'payment_id' => $payments[0]->id, 'name' => 'Second' ) );
		$this->booking( $type, array( 'payment_id' => $payments[1]->id, 'name' => 'Other' ) );

		$before = $wpdb->num_queries;
		$loaded = Payment::query()->with( 'booking' )->order_by( 'id', 'ASC' )->get();

		$this->assertSame( 2, $wpdb->num_queries - $before );
		$this->assertSame( $first->id, $loaded[0]->booking->id );
		$this->assertSame( 'Other', $loaded[1]->booking->name );
		$this->assertNull( $loaded[2]->booking );
		$this->assertNull( $loaded[2]->toArray()['booking'] );
		$this->assertSame( 'First', Payment::find( $payments[0]->id )->booking->name, 'lazy load on first access' );
	}

	public function test_where_has_over_has_one_and_with_count_refuses_it(): void {
		$type = $this->createBookingType();
		$live = Payment::create( array( 'amount' => 100, 'method' => 'cash', 'status' => 'pending' ) );
		$gone = Payment::create( array( 'amount' => 100, 'method' => 'cash', 'status' => 'pending' ) );
		$this->booking( $type, array( 'payment_id' => $live->id ) );
		$this->booking( $type, array( 'payment_id' => $gone->id, 'status' => BookingStatus::CANCELLED ) );

		$this->assertSame( array( $live->id ), $this->ids( Payment::query()->where_has( 'booking', static fn ( $q ) => $q->holdingSlot() )->get() ) );
		$this->assertSame( array( $gone->id ), $this->ids( Payment::query()->where_doesnt_have( 'booking', static fn ( $q ) => $q->holdingSlot() )->get() ) );

		$this->expectException( InvalidArgumentException::class );
		Payment::query()->with_count( 'booking' );
	}
}
