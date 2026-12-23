<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Exception;
use Techimium\SoloBooking\Core\Database\QueryBuilder;

class QueryBuilderTest extends IntegrationTestCase {

	private function builder(): QueryBuilder {
		return QueryBuilder::query()->table( 'sb_options' );
	}

	private function sql( QueryBuilder $builder ): string {
		return str_replace( $GLOBALS['wpdb']->prefix, '', $builder->to_sql() );
	}

	public function test_plain_where_is_unchanged(): void {
		$this->assertSame( "SELECT * FROM sb_options WHERE name = 'a' AND id > 3;", $this->sql( $this->builder()->where( 'name', 'a' )->where( 'id', '>', 3 ) ) );
	}

	public function test_or_where_is_grouped_so_it_cannot_escape_the_and_conditions_implicitly(): void {
		$sql = $this->sql( $this->builder()->where( 'name', 'a' )->where( 'id', '>', 3 )->or_where( 'name', 'b' )->or_where( 'name', 'c' ) );

		$this->assertSame( "SELECT * FROM sb_options WHERE (name = 'a' AND id > 3) OR (name = 'b') OR (name = 'c');", $sql );
	}

	public function test_or_where_alone_is_valid_sql(): void {
		$sql = $this->sql( $this->builder()->or_where( 'name', 'b' )->or_where( 'name', 'c' ) );

		$this->assertSame( "SELECT * FROM sb_options WHERE (name = 'b') OR (name = 'c');", $sql );
		$this->builder()->or_where( 'name', 'b' )->or_where( 'name', 'c' )->get();
		$this->assertSame( '', $GLOBALS['wpdb']->last_error );
	}

	public function test_where_lower_compares_both_sides_lowercased(): void {
		$this->assertSame( "SELECT * FROM sb_options WHERE LOWER(name) = LOWER('A_b');", $this->sql( $this->builder()->where_lower( 'name', 'A_b' ) ) );
	}

	public function test_null_comparisons_become_is_null(): void {
		$this->assertSame( 'SELECT * FROM sb_options WHERE value IS NULL;', $this->sql( $this->builder()->where( 'value', null ) ) );
		$this->assertSame( 'SELECT * FROM sb_options WHERE value IS NULL;', $this->sql( $this->builder()->where( 'value', '=', null ) ) );
		$this->assertSame( 'SELECT * FROM sb_options WHERE value IS NOT NULL;', $this->sql( $this->builder()->where( 'value', '!=', null ) ) );
		$this->assertSame( 'SELECT * FROM sb_options WHERE value IS NOT NULL;', $this->sql( $this->builder()->where( 'value', '<>', null ) ) );
	}

	public function test_null_with_an_ordering_operator_is_rejected(): void {
		$this->expectException( Exception::class );
		$this->builder()->where( 'value', '>', null )->to_sql();
	}

	public function test_null_values_do_not_shift_later_bindings(): void {
		$this->assertSame( "SELECT * FROM sb_options WHERE value IS NULL AND name = 'x';", $this->sql( $this->builder()->where( 'value', null )->where( 'name', 'x' ) ) );
	}

	public function test_where_in_and_not_in(): void {
		$this->assertSame( 'SELECT * FROM sb_options WHERE id IN (1,2);', $this->sql( $this->builder()->where_in( 'id', array( 1, 2 ) ) ) );
		$this->assertSame( 'SELECT * FROM sb_options WHERE id NOT IN (1,2);', $this->sql( $this->builder()->where( 'id', 'not in', array( 1, 2 ) ) ) );
	}

	public function test_operators_are_whitelisted(): void {
		foreach ( array( '= 1 OR 1=1 --', 'SLEEP(5)', '==', 'IS' ) as $operator ) {
			try {
				$this->builder()->where( 'id', $operator, 1 )->to_sql();
				$this->fail( "Operator '$operator' was accepted." );
			} catch ( Exception $e ) {
				$this->assertInstanceOf( Exception::class, $e );
			}
		}

		$this->assertStringContainsString( 'id <= 5', $this->sql( $this->builder()->where( 'id', '<=', 5 ) ) );
		$this->assertStringContainsString( 'name LIKE ', $this->sql( $this->builder()->where( 'name', 'like', 'a%' ) ) );
	}

	public function test_column_identifiers_are_validated(): void {
		$bad = array( 'id = 1 OR 1', 'id; DROP TABLE x', 'id`', '', 'a.b.c' );

		foreach ( $bad as $column ) {
			foreach ( array( 'where', 'or_where', 'where_date' ) as $method ) {
				try {
					$this->builder()->$method( $column, 1 );
					$this->fail( "$method accepted column '$column'." );
				} catch ( Exception $e ) {
					$this->assertInstanceOf( Exception::class, $e );
				}
			}
		}

		$this->assertStringContainsString( 'DATE(sb_options.created_at) = ', $this->sql( $this->builder()->where_date( 'sb_options.created_at', '2026-01-01' ) ) );
	}

	public function test_update_keys_are_validated(): void {
		$this->expectException( Exception::class );
		$this->builder()->where( 'id', 1 )->update( array( 'value` = 1, `name' => 'x' ) );
	}

	public function test_unscoped_delete_is_rejected_and_touches_nothing(): void {
		$this->setOption( 'a', '1' );

		try {
			$this->builder()->delete();
			$this->fail( 'Unscoped delete was allowed.' );
		} catch ( Exception $e ) {
			$this->assertSame( 1, $this->builder()->count() );
		}
	}

	public function test_unscoped_update_is_rejected_and_touches_nothing(): void {
		$this->setOption( 'a', '1' );

		try {
			$this->builder()->update( array( 'value' => '2' ) );
			$this->fail( 'Unscoped update was allowed.' );
		} catch ( Exception $e ) {
			$this->assertSame( '1', $this->builder()->where( 'name', 'a' )->first()->value );
		}
	}

	public function test_scoped_update_and_delete_still_work(): void {
		$this->setOption( 'a', '1' );
		$this->setOption( 'b', '1' );

		$this->builder()->where( 'name', 'a' )->update( array( 'value' => '2' ) );
		$this->assertSame( '2', $this->builder()->where( 'name', 'a' )->first()->value );
		$this->assertSame( '1', $this->builder()->where( 'name', 'b' )->first()->value );

		$this->builder()->where( 'name', 'a' )->delete();
		$this->assertSame( 1, $this->builder()->count() );
	}

	public function test_like_pattern_matches_the_term_literally(): void {
		$this->setOption( '100% sure', '1' );
		$this->setOption( '1000 sure', '1' );

		$names = $this->builder()->where( 'name', 'LIKE', QueryBuilder::like( '100%' ) )->pluck( 'name' );

		$this->assertSame( array( '100% sure' ), $names );
	}

	public function test_pluck_and_count_by(): void {
		$this->setOption( 'a', 'x' );
		$this->setOption( 'b', 'x' );
		$this->setOption( 'c', 'y' );

		$this->assertEqualsCanonicalizing( array( 'a', 'b', 'c' ), $this->builder()->pluck( 'name' ) );
		$this->assertSame(
			array(
				'x' => 2,
				'y' => 1,
			),
			$this->builder()->countBy( 'value' )
		);
		$this->assertSame( 3, $this->builder()->count(), 'Aggregates must not alter the builder they run on.' );
	}

	public function test_where_in_with_an_empty_list_matches_nothing(): void {
		$this->setOption( 'a', 'x' );

		$this->assertSame( 0, $this->builder()->where_in( 'id', array() )->count() );
	}

	public function test_order_by_raw_binds_after_where_and_having(): void {
		$sql = $this->sql(
			$this->builder()
				->where( 'name', 'a' )
				->select_raw( 'COUNT(*) AS n' )
				->group_by( 'name' )
				->having( 'n', '>', 1 )
				->order_by_raw( 'value = %s DESC', array( 'x' ) )
				->order_by( 'id', 'ASC' )
		);

		$this->assertSame( "SELECT COUNT(*) AS n FROM sb_options WHERE name = 'a' GROUP BY name HAVING n > 1 ORDER BY value = 'x' DESC, id ASC;", $sql );
	}

	public function test_order_by_raw_orders_rows_and_is_ignored_by_pagination_totals(): void {
		foreach ( array( 'b', 'a', 'c', 'a' ) as $i => $value ) {
			\Techimium\SoloBooking\App\Models\Option::create( array( 'name' => "raw_{$i}", 'value' => $value ) );
		}

		$query = $this->builder()->where( 'name', 'LIKE', 'raw_%' )->order_by_raw( 'value = %s DESC', array( 'a' ) )->order_by( 'name', 'ASC' );
		$page  = ( clone $query )->paginate( 1, 3 );

		$this->assertSame( 4, $page['total'] );
		$this->assertSame( array( 'raw_1', 'raw_3', 'raw_0' ), array_map( static fn ( $row ) => $row->name, $page['results'] ) );
		$this->assertSame( 4, ( clone $query )->count() );
		$this->assertSame( '', $GLOBALS['wpdb']->last_error );

		$chunked = array();
		( clone $query )->chunk(
			2,
			static function ( array $rows ) use ( &$chunked ) {
				foreach ( $rows as $row ) {
					$chunked[] = $row->name;
				}
			}
		);
		$this->assertSame( array( 'raw_1', 'raw_3', 'raw_0', 'raw_2' ), $chunked );
	}
}
