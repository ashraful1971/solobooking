<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Support\Period;

/**
 * The admin agenda's filters, shared by the list, its CSV export and `locate`, so the
 * three cannot drift. Built by BookingFiltersRequest; `nowUtc` is captured once per request.
 *
 * @since 1.0.0
 */
final class BookingFilters {

	/**
	 * Views of the bookings list.
	 *
	 * @since 1.0.0
	 */
	public const VIEWS = [ 'upcoming', 'pending', 'past', 'all' ];

	/**
	 * One of VIEWS.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $view;

	/**
	 * Status to match, null for any.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $status;

	/**
	 * Text to look for.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $search;

	/**
	 * Service to match, null for any.
	 *
	 * @since 1.0.0
	 * @var int|null
	 */
	public ?int $bookingTypeId;

	/**
	 * Day to match, null for any.
	 *
	 * @since 1.0.0
	 * @var Period|null
	 */
	public ?Period $date;

	/**
	 * Current UTC time, so that every query of a request agrees on "now".
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $nowUtc;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param string      $view          One of BookingFilters::VIEWS.
	 * @param string|null $status        Status to match, null for any.
	 * @param string      $search        Text to look for in name, email and phone.
	 * @param int|null    $bookingTypeId Id of the service.
	 * @param Period|null $date          Day to match, null for any.
	 * @param string      $nowUtc        Current UTC time, Y-m-d H:i:s.
	 */
	public function __construct( string $view, ?string $status, string $search, ?int $bookingTypeId, ?Period $date, string $nowUtc ) {
		$this->view          = $view;
		$this->status        = $status;
		$this->search        = $search;
		$this->bookingTypeId = $bookingTypeId;
		$this->date          = $date;
		$this->nowUtc        = $nowUtc;
	}
}
