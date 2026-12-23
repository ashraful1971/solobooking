<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database\Concerns;

defined( 'ABSPATH' ) || exit;

use InvalidArgumentException;
use Techimium\SoloBooking\Core\Database\Relation;

/**
 * Loads, counts and filters by the relations of the bound model.
 *
 * @since 1.0.0
 */
trait QueriesRelations {

	/**
	 * Eager-load model relations: with('bookingType') or with(['bookingType', 'payment']).
	 *
	 * @since 1.0.0
	 *
	 * @param string|string[] $relations Names of relation methods.
	 * @return self
	 */
	public function with( $relations ): self {
		$this->eagerLoad = array_merge( $this->eagerLoad, (array) $relations );

		return $this;
	}

	/**
	 * Add an integer `<relation>_count` column counting a hasMany relation, optionally constrained.
	 *
	 * @since 1.0.0
	 *
	 * @param string        $relation   Name of the relation method.
	 * @param callable|null $constraint Receives the related query to narrow it.
	 * @return self
	 */
	public function withCount( string $relation, ?callable $constraint = null ): self {
		[ $link, $sub ] = $this->relationSubquery( $relation, $constraint );

		$alias              = strtolower( (string) preg_replace( '/(?<!^)[A-Z]/', '_$0', $relation ) ) . '_count';
		$this->withCounts[] = [ $alias, $link, $sub ];

		return $this;
	}

	/**
	 * Rows that have at least one related row (hasMany / hasOne) or whose related row matches (belongsTo), optionally constrained.
	 *
	 * @since 1.0.0
	 *
	 * @param string        $relation   Name of the relation method.
	 * @param callable|null $constraint Receives the related query to narrow it.
	 * @return self
	 */
	public function whereHas( string $relation, ?callable $constraint = null ): self {
		[ $link, $sub ] = $this->relationSubquery( $relation, $constraint, true );
		$this->wheres[] = [ $link, 'EXISTS', $sub ];

		return $this;
	}

	/**
	 * Keep rows without a related row, or without one that matches.
	 *
	 * @since 1.0.0
	 *
	 * @param string        $relation   Name of the relation method.
	 * @param callable|null $constraint Receives the related query to narrow it.
	 * @return self
	 */
	public function whereDoesntHave( string $relation, ?callable $constraint = null ): self {
		[ $link, $sub ] = $this->relationSubquery( $relation, $constraint, true );
		$this->wheres[] = [ $link, 'NOT EXISTS', $sub ];

		return $this;
	}

	/**
	 * Build the query on the related table.
	 *
	 * @since 1.0.0
	 *
	 * @param string        $name           Name of the relation method.
	 * @param callable|null $constraint     Receives the related query to narrow it.
	 * @param bool          $allowBelongsTo Whether to accept relations to a single row.
	 * @return array{0: string, 1: self} Join condition and a builder for the related table.
	 */
	private function relationSubquery( string $name, ?callable $constraint, bool $allowBelongsTo = false ): array {
		$relation = $this->model ? $this->model::describeRelation( $name ) : null;

		if ( $relation === null || ( $relation->type !== Relation::HAS_MANY && ! ( $allowBelongsTo && in_array( $relation->type, [ Relation::BELONGS_TO, Relation::HAS_ONE ], true ) ) ) ) {
			throw new InvalidArgumentException( esc_html( sprintf( 'Unknown hasMany relation "%s".', $name ) ) );
		}

		$sub = $relation->related::query();
		if ( $constraint !== null ) {
			$constraint( $sub );
		}

		$link = $relation->type === Relation::BELONGS_TO
			? $sub->table . '.' . $relation->localKey . ' = ' . $this->table . '.' . $relation->foreignKey
			: $sub->table . '.' . $relation->foreignKey . ' = ' . $this->table . '.' . $relation->localKey;

		return [ $link, $sub ];
	}
}
