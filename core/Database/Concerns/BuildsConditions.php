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

	/**
	 * Keep rows that meet a condition; null compares with IS NULL.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column   Column name.
	 * @param mixed  $operator Comparison operator, or the value when only two arguments are given.
	 * @param mixed  $value    Value to compare with.
	 * @return self
	 */
	public function where( string $column, $operator, $value = null ): self {
		return $this->addCondition( $this->wheres, $column, $operator, $value, func_num_args() );
	}

	/**
	 * Accept rows that meet this condition instead of the AND ones.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column   Column name.
	 * @param mixed  $operator Comparison operator, or the value when only two arguments are given.
	 * @param mixed  $value    Value to compare with.
	 * @return self
	 */
	public function orWhere( string $column, $operator, $value = null ): self {
		return $this->addCondition( $this->orWheres, $column, $operator, $value, func_num_args() );
	}

	/**
	 * Compare the date part of a column.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column   Column name.
	 * @param mixed  $operator Comparison operator, or the value when only two arguments are given.
	 * @param mixed  $value    Value to compare with.
	 * @return self
	 */
	public function whereDate( string $column, $operator, $value = null ): self {
		$this->assertIdentifier( $column );

		return $this->addCondition( $this->wheres, 'DATE(' . $column . ')', $operator, $value, func_num_args(), false );
	}

	/**
	 * `LOWER(column) = LOWER(%s)`: a case-insensitive match under any collation.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @param string $value  Value to compare with.
	 * @return self
	 */
	public function whereLower( string $column, string $value ): self {
		$this->assertIdentifier( $column );

		$this->wheres[] = [ $column, 'LOWER', $value ];

		return $this;
	}

	/**
	 * Keep rows whose column has one of the values; an empty list matches nothing.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @param array  $value  Value to compare with.
	 * @return self
	 */
	public function whereIn( string $column, array $value ): self {
		return $this->where( $column, 'IN', $value );
	}

	/**
	 * Keep rows between two values, both included.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @param mixed  $start  Lowest value.
	 * @param mixed  $end    Highest value.
	 * @return self
	 */
	public function whereBetween( string $column, $start, $end ): self {
		$this->assertIdentifier( $column );

		$this->betweens[] = [ $column, $start, $end ];

		return $this;
	}

	/**
	 * Half-open `column >= $from AND column < $to`, for UTC period bounds.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @param mixed  $from   Lowest value, included.
	 * @param mixed  $to     Upper limit, not included.
	 * @return self
	 */
	public function whereRange( string $column, $from, $to ): self {
		return $this->where( $column, '>=', $from )->where( $column, '<', $to );
	}

	/**
	 * `AND ( ... )`: $callback receives a builder whose conditions form one parenthesised group.
	 *
	 * @since 1.0.0
	 *
	 * @param callable $callback Receives the query to add conditions to.
	 * @return self
	 */
	public function whereGroup( callable $callback ): self {
		return $this->addGroup( $this->wheres, $callback );
	}

	/**
	 * `OR ( ... )`: an alternative to the AND conditions, like orWhere().
	 *
	 * @since 1.0.0
	 *
	 * @param callable $callback Receives the query to add conditions to.
	 * @return self
	 */
	public function orWhereGroup( callable $callback ): self {
		return $this->addGroup( $this->orWheres, $callback );
	}

	/**
	 * Rows where any of $columns contains $term literally. A blank term adds nothing.
	 *
	 * @since 1.0.0
	 *
	 * @param array  $columns Column names.
	 * @param string $term    Text to look for.
	 * @return self
	 */
	public function search( array $columns, string $term ): self {
		$term = trim( $term );

		if ( $term === '' || empty( $columns ) ) {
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

	/**
	 * Filter groups by an aggregate alias, with where()'s operators and NULL rules.
	 *
	 * @since 1.0.0
	 *
	 * @param string $alias    Name of the computed column.
	 * @param mixed  $operator Comparison operator, or the value when only two arguments are given.
	 * @param mixed  $value    Value to compare with.
	 * @return self
	 */
	public function having( string $alias, $operator, $value = null ): self {
		return $this->addCondition( $this->havings, $alias, $operator, $value, func_num_args() );
	}

	/**
	 * Check an operator.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $operator Comparison operator, or the value when only two arguments are given.
	 * @return string
	 */
	protected function normalizeOperator( $operator ): string {
		$normalized = strtoupper( (string) preg_replace( '/\s+/', ' ', trim( (string) $operator ) ) );

		if ( ! in_array( $normalized, self::OPERATORS, true ) ) {
			throw new Exception( esc_html__( 'Invalid comparison operator.', 'solo-booking' ) );
		}

		return $normalized;
	}

	/**
	 * Add a condition to a list.
	 *
	 * @since 1.0.0
	 *
	 * @param array       $target   List of conditions to add to.
	 * @param string      $column   Column name.
	 * @param string|null $operator Pass-through of where()'s second argument.
	 * @param mixed       $value    Value to compare with.
	 * @param int         $argCount func_num_args() of the caller: 2 means `where(col, value)`.
	 * @param bool        $validate Whether the column is a plain name that must be checked.
	 * @return self
	 */
	private function addCondition( array &$target, string $column, $operator, $value, int $argCount, bool $validate = true ): self {
		if ( $argCount === 2 ) {
			$value    = $operator;
			$operator = '=';
		}

		if ( $validate ) {
			$this->assertIdentifier( $column );
		}

		$target[] = [ $column, $this->normalizeOperator( $operator ), $value ];

		return $this;
	}

	/**
	 * Add a parenthesised group to a list.
	 *
	 * @since 1.0.0
	 *
	 * @param array    $target   List of conditions to add to.
	 * @param callable $callback Receives the query to add conditions to.
	 * @return self
	 */
	private function addGroup( array &$target, callable $callback ): self {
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
