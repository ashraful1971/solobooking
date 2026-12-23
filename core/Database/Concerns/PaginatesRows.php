<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database\Concerns;

defined( 'ABSPATH' ) || exit;

use Exception;

/**
 * Reads a long result page by page.
 *
 * @since 1.0.0
 */
trait PaginatesRows {

	/**
	 * One page of the query. Filters, grouping and having apply before LIMIT, and `total`
	 * covers the whole match whatever limit/offset were set earlier.
	 *
	 * @since 1.0.0
	 *
	 * @param int $page  Page number, starting at 1.
	 * @param int $limit Most rows to return.
	 * @return array
	 */
	public function paginate( int $page = 1, int $limit = 10 ): array {
		if ( $limit < 1 ) {
			throw new Exception( esc_html__( 'Limit cannot be less than 1', 'solo-booking' ) );
		}

		$page    = max( 1, $page );
		$total   = $this->unpaged()->count();
		$results = $this->limit( $limit )->offset( ( $page - 1 ) * $limit )->get();

		return static::pageResult( $results, $total, $limit, $page );
	}

	/**
	 * The paginated response envelope, also for pages built from raw queries.
	 *
	 * @since 1.0.0
	 *
	 * @param array $results Rows of this page.
	 * @param int   $total   Rows on all pages.
	 * @param int   $limit   Most rows to return.
	 * @param int   $page    Page number, starting at 1.
	 * @return array
	 */
	public static function pageResult( array $results, int $total, int $limit, int $page ): array {
		return [
			'results'      => $results,
			'count'        => count( $results ),
			'total'        => $total,
			'limit'        => $limit,
			'current_page' => $page,
			'has_more'     => (int) ceil( $total / $limit ) > $page,
		];
	}

	/**
	 * Run $callback( array $models, int $page ) over every row in pages of $size, in the query's
	 * order (id when it has none); return false from it to stop. Throws if limit/offset are set.
	 * Plain id order pages by keyset (`id > last`), so rows deleted meanwhile are never skipped;
	 * any other order pages by offset.
	 *
	 * @since 1.0.0
	 *
	 * @param int      $size     Rows per batch.
	 * @param callable $callback Receives the models and the page number.
	 * @return void
	 */
	public function chunk( int $size, callable $callback ): void {
		if ( $size < 1 ) {
			throw new Exception( esc_html__( 'Chunk size cannot be less than 1', 'solo-booking' ) );
		}

		if ( null !== $this->limit || null !== $this->offset ) {
			throw new Exception( esc_html__( 'chunk() cannot be combined with limit() or offset().', 'solo-booking' ) );
		}

		$query = clone $this;
		if ( empty( $query->orderBys ) && empty( $query->groupBys ) ) {
			$query->orderBy( 'id', 'ASC' );
		}

		$keyset = [ [ 'id', 'ASC' ] ] === $query->orderBys
			&& empty( $query->orWheres )
			&& empty( $query->groupBys );
		$last   = null;

		for ( $page = 1;; $page++ ) {
			$next = clone $query;
			if ( $keyset ) {
				$next->limit( $size );
				if ( null !== $last ) {
					$next->where( 'id', '>', $last );
				}
			} else {
				$next->limit( $size )->offset( ( $page - 1 ) * $size );
			}

			$rows = $next->get();

			if ( empty( $rows ) || false === $callback( $rows, $page ) || count( $rows ) < $size ) {
				return;
			}

			$last = end( $rows )->id;
		}
	}
}
