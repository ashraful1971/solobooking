<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Support\Period;

/**
 * The admin agenda's filters, shared by the list, its CSV export and `locate`, so the
 * three cannot drift. Built by BookingFiltersRequest; `nowUtc` is captured once per request.
 */
final class BookingFilters {

	public const VIEWS = array( 'upcoming', 'pending', 'past', 'all' );

	public string $view;

	public ?string $status;

	public string $search;

	public ?int $bookingTypeId;

	public ?Period $date;

	public string $nowUtc;

	public function __construct( string $view, ?string $status, string $search, ?int $bookingTypeId, ?Period $date, string $nowUtc ) {
		$this->view          = $view;
		$this->status        = $status;
		$this->search        = $search;
		$this->bookingTypeId = $bookingTypeId;
		$this->date          = $date;
		$this->nowUtc        = $nowUtc;
	}
}
