<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

/**
 * Which clients to list, and in what order.
 *
 * @since 1.0.0
 */
final class ClientFilters {

	/**
	 * Text to find in the name, email or phone; blank for all.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $search;

	/**
	 * One of all, returning, unbooked.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $filter;

	/**
	 * A key of Booking::CLIENT_SORTABLE.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $sort;

	/**
	 * Either asc or desc.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $direction;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param string $search    Text to find in the name, email or phone; blank for all.
	 * @param string $filter    One of all, returning, unbooked.
	 * @param string $sort      A key of Booking::CLIENT_SORTABLE.
	 * @param string $direction Either asc or desc.
	 */
	public function __construct( string $search, string $filter, string $sort, string $direction ) {
		$this->search    = $search;
		$this->filter    = $filter;
		$this->sort      = $sort;
		$this->direction = $direction;
	}
}
