<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database\Concerns;

defined( 'ABSPATH' ) || exit;

use Exception;

/**
 * Turns the collected query parts into SQL with placeholders.
 *
 * @since 1.0.0
 */
trait CompilesSql {

	public function toSql() {
		return $this->bind( $this->buildQuery() );
	}

	/** Build the SELECT statement, filling $this->bindings. */
	public function buildQuery(): string {
		if ( empty( $this->table ) ) {
			throw new Exception( esc_html__( 'Table name is required', 'solo-booking' ) );
		}

		$this->bindings = [];
		$select         = $this->compileSelect();

		return $this->compile( 'SELECT ' . $select . ' FROM ' . $this->table, true, $this->bindings );
	}

	/** The select list; its bindings are left in $this->bindings, ahead of the WHERE ones. */
	protected function compileSelect(): string {
		$parts = [];

		if ( [ '*' ] !== $this->columns ) {
			$parts = $this->columns;
		} elseif ( ! empty( $this->withCounts ) ) {
			$parts[] = $this->table . '.*';
		} elseif ( empty( $this->selectRaw ) ) {
			$parts[] = '*';
		}

		foreach ( $this->selectRaw as [ $expression, $bindings ] ) {
			$parts[]        = $expression;
			$this->bindings = array_merge( $this->bindings, array_values( $bindings ) );
		}

		foreach ( $this->withCounts as [ $alias, $link, $sub ] ) {
			$parts[] = $this->subquery( 'COUNT(*)', $link, $sub ) . ' AS ' . $alias;
		}

		return implode( ', ', $parts );
	}

	/** `(SELECT $select FROM related WHERE $link [AND (constraints)])`, registering the constraints' bindings. */
	protected function subquery( string $select, string $link, self $sub ): string {
		$sub->bindings  = [];
		$inner          = $sub->compileConditions();
		$this->bindings = array_merge( $this->bindings, $sub->bindings );

		$extra = '' === $inner ? '' : ' AND (' . $inner . ')';

		return '(SELECT ' . $select . ' FROM ' . $sub->table . ' WHERE ' . $link . $extra . ')';
	}

	protected function compile( string $head, bool $tail = false, array $headBindings = [] ): string {
		if ( empty( $this->table ) ) {
			throw new Exception( esc_html__( 'Table name is required', 'solo-booking' ) );
		}

		$this->bindings = $headBindings;
		$sql            = $head . $this->compileWhere();

		if ( $tail ) {
			if ( ! empty( $this->groupBys ) ) {
				$sql .= ' GROUP BY ' . implode( ', ', $this->groupBys );
			}

			if ( ! empty( $this->havings ) ) {
				$havings = array_map( [ $this, 'compileCondition' ], $this->havings );
				$sql    .= ' HAVING ' . implode( ' AND ', $havings );
			}

			if ( ! empty( $this->orderBys ) ) {
				$orders = [];
				foreach ( $this->orderBys as $order ) {
					$orders[] = rtrim( $order[0] . ' ' . $order[1] );
					if ( isset( $order[2] ) ) {
						$this->bindings = array_merge( $this->bindings, $order[2] );
					}
				}
				$sql .= ' ORDER BY ' . implode( ', ', $orders );
			}

			if ( null !== $this->limit ) {
				$sql             .= ' LIMIT %d';
				$this->bindings[] = $this->limit;
			}

			if ( null !== $this->offset ) {
				$sql             .= ' OFFSET %d';
				$this->bindings[] = $this->offset;
			}
		}

		return $sql . ';';
	}

	protected function compileWhere(): string {
		$conditions = $this->compileConditions();

		return '' === $conditions ? '' : ' WHERE ' . $conditions;
	}

	/** `(a AND b) OR (c) OR (d)`: OR conditions are alternatives to the AND group as a whole. */
	protected function compileConditions(): string {
		$and = array_map( [ $this, 'compileCondition' ], $this->wheres );

		foreach ( $this->betweens as [ $column, $start, $end ] ) {
			$and[] = '( ' . $column . ' BETWEEN ' . $this->placeholderFor( $start ) . ' AND ' . $this->placeholderFor( $end ) . ' )';
			array_push( $this->bindings, $start, $end );
		}

		$or = [];
		foreach ( $this->orWheres as $condition ) {
			$or[] = '(' . $this->compileCondition( $condition ) . ')';
		}

		if ( ! empty( $and ) && ! empty( $or ) ) {
			array_unshift( $or, '(' . implode( ' AND ', $and ) . ')' );
		} elseif ( ! empty( $and ) ) {
			return implode( ' AND ', $and );
		}

		return implode( ' OR ', $or );
	}

	/** Compile one [column, operator, value] condition and register its bindings. */
	protected function compileCondition( array $condition ): string {
		[ $column, $operator, $value ] = $condition;

		if ( 'GROUP' === $operator ) {
			$value->bindings = [];
			$sql             = '(' . $value->compileConditions() . ')';
			$this->bindings  = array_merge( $this->bindings, $value->bindings );

			return $sql;
		}

		if ( 'LOWER' === $operator ) {
			$this->bindings[] = $value;

			return 'LOWER(' . $column . ') = LOWER(%s)';
		}

		if ( 'EXISTS' === $operator || 'NOT EXISTS' === $operator ) {
			return $operator . ' ' . $this->subquery( '1', $column, $value );
		}

		if ( null === $value ) {
			if ( '=' === $operator ) {
				return $column . ' IS NULL';
			}

			if ( '!=' === $operator || '<>' === $operator ) {
				return $column . ' IS NOT NULL';
			}

			throw new Exception( esc_html__( 'NULL can only be compared with =, != or <>.', 'solo-booking' ) );
		}

		if ( 'IN' === $operator || 'NOT IN' === $operator ) {
			if ( ! is_array( $value ) ) {
				throw new Exception( esc_html__( 'IN requires an array of values.', 'solo-booking' ) );
			}

			// `IN ()` is invalid SQL; an empty set matches nothing (NOT IN: everything).
			if ( empty( $value ) ) {
				return 'IN' === $operator ? '0 = 1' : '1 = 1';
			}

			$this->bindings = array_merge( $this->bindings, array_values( $value ) );

			return $column . ' ' . $operator . ' (' . implode( ',', array_map( [ $this, 'placeholderFor' ], $value ) ) . ')';
		}

		$this->bindings[] = $value;

		return $column . ' ' . $operator . ' ' . $this->placeholderFor( $value );
	}

	/** Identifiers cannot be bound via prepare(), so only `column` or `table.column` are accepted. */
	protected function assertIdentifier( string $identifier ): void {
		if ( ! preg_match( '/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)?$/', $identifier ) ) {
			throw new Exception( esc_html__( 'Invalid column name.', 'solo-booking' ) );
		}
	}

	private function bind( string $sql ): string {
		return empty( $this->bindings ) ? $sql : $this->db->prepare( $sql, $this->bindings );
	}

	private function placeholderFor( $value ): string {
		if ( is_null( $value ) ) {
			return 'NULL';
		}

		return is_int( $value ) ? '%d' : ( is_float( $value ) ? '%f' : '%s' );
	}
}
