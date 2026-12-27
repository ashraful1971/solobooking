<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

/**
 * Which page of a list to show. Out-of-range values are brought into range.
 *
 * @since 1.0.0
 */
final class Pagination {

	/**
	 * Rows per page when none is asked for.
	 *
	 * @since 1.0.0
	 */
	public const DEFAULT_PER_PAGE = 10;

	/**
	 * Most rows per page.
	 *
	 * @since 1.0.0
	 */
	public const MAX_PER_PAGE = 100;

	/**
	 * Page number, from 1.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	public int $page;

	/**
	 * Rows per page.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	public int $perPage;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param int $page    Page number.
	 * @param int $perPage Rows per page; the default when below 1.
	 */
	public function __construct( int $page = 1, int $perPage = self::DEFAULT_PER_PAGE ) {
		$this->page    = max( 1, $page );
		$this->perPage = $perPage < 1 ? self::DEFAULT_PER_PAGE : min( self::MAX_PER_PAGE, $perPage );
	}
}
