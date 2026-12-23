<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\HoursPreviewRequest;
use Techimium\SoloBooking\App\Services\Schedule\BusinessHours;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * Preview of unsaved business hours.
 *
 * @since 1.0.0
 */
class HoursPreviewController {

	/**
	 * Projects hours onto dates.
	 *
	 * @since 1.0.0
	 * @var BusinessHours
	 */
	private BusinessHours $hours;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param BusinessHours $hours Projects hours onto dates.
	 */
	public function __construct( BusinessHours $hours ) {
		$this->hours = $hours;
	}

	/**
	 * Get the open hours of each requested day.
	 *
	 * @since 1.0.0
	 *
	 * @param HoursPreviewRequest $request The request.
	 * @return Response
	 */
	public function store( HoursPreviewRequest $request ): Response {
		return Response::success( $this->hours->previewDates( $request->toDto() ) );
	}
}
