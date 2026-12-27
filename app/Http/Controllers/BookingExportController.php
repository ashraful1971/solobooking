<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\BookingFiltersRequest;
use Techimium\SoloBooking\App\Services\Booking\BookingExport;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * CSV download of the bookings list.
 *
 * @since 1.0.0
 */
class BookingExportController {

	/**
	 * Builds the CSV.
	 *
	 * @since 1.0.0
	 * @var BookingExport
	 */
	private BookingExport $export;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingExport $export Builds the CSV.
	 */
	public function __construct( BookingExport $export ) {
		$this->export = $export;
	}

	/**
	 * Get the CSV.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingFiltersRequest $request The request.
	 * @return Response
	 */
	public function show( BookingFiltersRequest $request ): Response {
		return Response::success( $this->export->csv( $request->toDto() ) );
	}
}
