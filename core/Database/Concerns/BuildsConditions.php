<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database\Concerns;

defined( 'ABSPATH' ) || exit;

use Exception;

/**
 * WHERE and HAVING conditions of a query.
 *
 * @since 1.0.0
 */
trait BuildsConditions {

	public function where( string $column, $operator, $value = null ) {
		return $this->addCondition( $this->wheres, $column, $operator, $value, func_num_args() );
	}

	public function orWhere( string $column, $operator, $value = null ) {
		return $this->addCondition( $this->orWheres, $column, $operator, $value, func_num_args() );
	}

	public function whereDate( string $column, $operator, $value = null ) {
		$this->assertIdentifier( $column );

		return $this->addCondition( $this->wheres, 'DATE(' . $column . ')', $operator, $value, func_num_args(), false );
	}

	/** `LOWER(column) = LOWER(%s)`: a case-insensitive match under any collation. */
	public function whereLower( string $column, string $value ) {
		$this->assertIdentifier( $column );

		$this->wheres[] = [ $column, 'LOWER', $value ];

		return $this;
	}

	public function whereIn( string $column, array $value ) {
		return $this->where( $column, 'IN', $value );
	}

	public function whereBetween( string $column, $start, $end ) {
		$this->assertIdentifier( $column );

		$this->betweens[] = [ $column, $start, $end ];

		return $this;
	}

	/** Half-open `column >= $from AND column < $to`, for UTC period bounds. */
	public function whereRange( string $column, $from, $to ) {
		return $this->where( $column, '>=', $from )->where( $column, '<', $to );
	}

	/** `AND ( ... )`: $callback receives a builder whose conditions form one parenthesised group. */
	public function whereGroup( callable $callback ) {
		return $this->addGroup( $this->wheres, $callback );
	}

	/** `OR ( ... )`: an alternative to the AND conditions, like orWhere(). */
	public function orWhereGroup( callable $callback ) {
		return $this->addGroup( $this->orWheres, $callback );
	}

	/** Rows where any of $columns contains $term literally. A blank term adds nothing. */
	public function search( array $columns, string $term ) {
		$term = trim( $term );

		if ( '' === $term || empty( $columns ) ) {
			return $this;
		}

		$like = static::like( $term );

		return $this->whereGroup(
			static function ( self $group ) use ( $columns, $like ) {
				foreach ( $columns as $column ) {
					$group->orWhere( (string) $column, 'LIKE', $like );
				}
			}
		);
	}

	/** Filter groups by an aggregate alias, with where()'s operators and NULL rules. */
	public function having( string $alias, $operator, $value = null ) {
		return $this->addCondition( $this->havings, $alias, $operator, $value, func_num_args() );
	}

	protected function normalizeOperator( $operator ): string {
		$normalized = strtoupper( (string) preg_replace( '/\s+/', ' ', trim( (string) $operator ) ) );

		if ( ! in_array( $normalized, self::OPERATORS, true ) ) {
			throw new Exception( esc_html__( 'Invalid comparison operator.', 'solo-booking' ) );
		}

		return $normalized;
	}

	/**
	 * @param string|null $operator Pass-through of where()'s second argument.
	 * @param int         $argCount func_num_args() of the caller: 2 means `where(col, value)`.
	 */
	private function addCondition( array &$target, string $column, $operator, $value, int $argCount, bool $validate = true ) {
		if ( 2 === $argCount ) {
			$value    = $operator;
			$operator = '=';
		}

		if ( $validate ) {
			$this->assertIdentifier( $column );
		}

		$target[] = [ $column, $this->normalizeOperator( $operator ), $value ];

		return $this;
	}

	private function addGroup( array &$target, callable $callback ) {
		$group        = new static();
		$group->table = $this->table;
		$group->model = $this->model;

		$callback( $group );

		if ( ! empty( $group->wheres ) || ! empty( $group->orWheres ) || ! empty( $group->betweens ) ) {
			$target[] = [ null, 'GROUP', $group ];
		}

		return $this;
	}
}
