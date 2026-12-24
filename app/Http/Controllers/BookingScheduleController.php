<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\BookingScheduleRequest;
use Techimium\SoloBooking\App\Http\Resources\ScheduleBookingResource;
use Techimium\SoloBooking\App\Services\Booking\BookingScheduleService;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * The week panel.
 *
 * @since 1.0.0
 */
class BookingScheduleController {

	/**
	 * Reads working hours and bookings per day.
	 *
	 * @since 1.0.0
	 * @var BookingScheduleService
	 */
	private BookingScheduleService $schedule;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingScheduleService $schedule Reads working hours and bookings per day.
	 */
	public function __construct( BookingScheduleService $schedule ) {
		$this->schedule = $schedule;
	}

	/**
	 * Get working hours and bookings per day.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingScheduleRequest $request The request.
	 * @return Response
	 */
	public function show( BookingScheduleRequest $request ): Response {
		$schedule = $this->schedule->forPeriod( $request->period() );

		$schedule['bookings'] = ScheduleBookingResource::collection( $schedule['bookings'] );

		return Response::success( $schedule );
	}
}
