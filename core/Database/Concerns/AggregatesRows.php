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

	/**
	 * Get the values of one column.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @return array
	 */
	public function pluck( string $column ): array {
		$this->assertIdentifier( $column );

		return (array) $this->fetch( 'get_col', ( clone $this )->plain()->select( [ $column ] )->toSql() );
	}

	/**
	 * Count rows per value of a column.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @return array<string,int> Row count per distinct value of $column.
	 */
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

	/**
	 * Check whether any row matches.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function exists(): bool {
		return $this->count() > 0;
	}

	/**
	 * Rows matching; for a grouped or having() query, the number of resulting rows.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @return int
	 */
	public function count( string $column = '*' ): int {
		if ( empty( $this->groupBys ) && empty( $this->havings ) ) {
			return (int) $this->aggregate( 'COUNT', $column );
		}

		$inner = rtrim( $this->unpaged( true )->toSql(), ';' );

		return (int) $this->fetch( 'get_var', 'SELECT COUNT(*) FROM (' . $inner . ') AS sb_groups;' );
	}

	/**
	 * Add up a column.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @return string|null
	 */
	public function sum( string $column ) {
		return $this->aggregate( 'SUM', $column );
	}

	/**
	 * Get the average of a column.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @return string|null
	 */
	public function avg( string $column ) {
		return $this->aggregate( 'AVG', $column );
	}

	/**
	 * Get the highest value of a column.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @return string|null
	 */
	public function max( string $column ) {
		return $this->aggregate( 'MAX', $column );
	}

	/**
	 * Get the lowest value of a column.
	 *
	 * @since 1.0.0
	 *
	 * @param string $column Column name.
	 * @return string|null
	 */
	public function min( string $column ) {
		return $this->aggregate( 'MIN', $column );
	}

	/**
	 * A copy without the select extras (counts, raw aggregates), for scalar aggregates.
	 *
	 * @since 1.0.0
	 *
	 * @return self
	 */
	private function plain(): self {
		$this->selectRaw  = [];
		$this->withCounts = [];

		return $this;
	}

	/**
	 * A copy ignoring limit/offset (and ordering when $keepOrder is false).
	 *
	 * @since 1.0.0
	 *
	 * @param bool $keepOrder Whether to keep the order.
	 * @return self
	 */
	private function unpaged( bool $keepOrder = false ): self {
		$copy           = clone $this;
		$copy->limit    = null;
		$copy->offset   = null;
		$copy->orderBys = $keepOrder ? $copy->orderBys : [];

		return $copy;
	}

	/**
	 * Run an SQL function over the matching rows.
	 *
	 * @since 1.0.0
	 *
	 * @param string $aggregate SQL function.
	 * @param string $column    Column name.
	 * @return mixed
	 */
	private function aggregate( string $aggregate, string $column ) {
		if ( '*' !== $column ) {
			$this->assertIdentifier( $column );
		}

		$query           = ( clone $this )->plain()->select( [ $aggregate . '(' . $column . ')' ] );
		$query->orderBys = [];

		return $this->fetch( 'get_var', $query->toSql() );
	}
}
