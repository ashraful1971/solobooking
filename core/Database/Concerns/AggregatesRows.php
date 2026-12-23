<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database\Concerns;

defined( 'ABSPATH' ) || exit;

/**
 * Counts, sums and other single-value results.
 *
 * @since 1.0.0
 */
trait AggregatesRows {

	/** @return array */
	public function pluck( string $column ) {
		$this->assertIdentifier( $column );

		return (array) $this->fetch( 'get_col', ( clone $this )->plain()->select( [ $column ] )->toSql() );
	}

	/** @return array<string,int> Row count per distinct value of $column. */
	public function countBy( string $column ): array {
		$this->assertIdentifier( $column );

		$query  = ( clone $this )->plain()
			->select( [ $column . ' AS value', 'COUNT(*) AS total' ] )
			->groupBy( $column );
		$rows   = (array) $this->fetch( 'get_results', $query->toSql() );
		$counts = [];
		foreach ( $rows as $row ) {
			$counts[ $row->value ] = (int) $row->total;
		}

		return $counts;
	}

	public function exists(): bool {
		return $this->count() > 0;
	}

	/** Rows matching; for a grouped or having() query, the number of resulting rows. */
	public function count( string $column = '*' ): int {
		if ( empty( $this->groupBys ) && empty( $this->havings ) ) {
			return (int) $this->aggregate( 'COUNT', $column );
		}

		$inner = rtrim( $this->unpaged( true )->toSql(), ';' );

		return (int) $this->fetch( 'get_var', 'SELECT COUNT(*) FROM (' . $inner . ') AS sb_groups;' );
	}

	/** @return string|null */
	public function sum( string $column ) {
		return $this->aggregate( 'SUM', $column );
	}

	/** @return string|null */
	public function avg( string $column ) {
		return $this->aggregate( 'AVG', $column );
	}

	/** @return string|null */
	public function max( string $column ) {
		return $this->aggregate( 'MAX', $column );
	}

	/** @return string|null */
	public function min( string $column ) {
		return $this->aggregate( 'MIN', $column );
	}

	/** A copy without the select extras (counts, raw aggregates), for scalar aggregates. */
	private function plain(): self {
		$this->selectRaw  = [];
		$this->withCounts = [];

		return $this;
	}

	/** A copy ignoring limit/offset (and ordering when $keepOrder is false). */
	private function unpaged( bool $keepOrder = false ): self {
		$copy           = clone $this;
		$copy->limit    = null;
		$copy->offset   = null;
		$copy->orderBys = $keepOrder ? $copy->orderBys : [];

		return $copy;
	}

	/** @return mixed */
	private function aggregate( string $aggregate, string $column ) {
		if ( '*' !== $column ) {
			$this->assertIdentifier( $column );
		}

		$query           = ( clone $this )->plain()->select( [ $aggregate . '(' . $column . ')' ] );
		$query->orderBys = [];

		return $this->fetch( 'get_var', $query->toSql() );
	}
}
