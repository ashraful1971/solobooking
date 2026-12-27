<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

/**
 * Which services to list, and in what order.
 *
 * @since 1.0.0
 */
final class BookingTypeFilters {

	/**
	 * One of all, active, hidden.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $status;

	/**
	 * Text to find in the name; blank for all.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $search;

	/**
	 * Order by creation: asc or desc.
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
	 * @param string $status    One of all, active, hidden.
	 * @param string $search    Text to find in the name; blank for all.
	 * @param string $direction Order by creation: asc or desc.
	 */
	public function __construct( string $status, string $search, string $direction ) {
		$this->status    = $status;
		$this->search    = $search;
		$this->direction = $direction;
	}
}
