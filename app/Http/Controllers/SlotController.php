<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\AdminSlotsRequest;
use Techimium\SoloBooking\App\Http\Requests\NextSlotRequest;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * Open times.
 *
 * @since 1.0.0
 */
class SlotController {

	/**
	 * Knows which times are offered.
	 *
	 * @since 1.0.0
	 * @var SlotService
	 */
	private SlotService $slots;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param SlotService $slots Knows which times are offered.
	 */
	public function __construct( SlotService $slots ) {
		$this->slots = $slots;
	}

	/**
	 * Get a month of times for the booking form. The month and year default to the current ones.
	 *
	 * @since 1.0.0
	 *
	 * @param Request $request The request.
	 * @return Response
	 */
	public function index( Request $request ): Response {
		[ $year, $month ] = array_map( 'intval', explode( '-', $this->slots->currentMonth() ) );

		$month = sprintf( '%d-%d', $request->integer( 'year', $year ), max( 1, $request->integer( 'month', $month ) ) );

		return Response::success( $this->slots->month( $request->integer( 'type' ), $month ) );
	}

	/**
	 * Get a month of times for the owner's booking editor.
	 *
	 * @since 1.0.0
	 *
	 * @param AdminSlotsRequest $request The request.
	 * @return Response
	 */
	public function admin( AdminSlotsRequest $request ): Response {
		return Response::success( $this->slots->month( $request->integer( 'booking_type_id' ), $request->month(), $request->excludedBookingId() ) );
	}

	/**
	 * Get the next day with an open time.
	 *
	 * @since 1.0.0
	 *
	 * @param NextSlotRequest $request The request.
	 * @return Response
	 */
	public function next( NextSlotRequest $request ): Response {
		$date = $this->slots->nextDate( $request->integer( 'booking_type_id' ), $request->string( 'after' ), $request->excludedBookingId() );

		return Response::success( [ 'date' => $date ] );
	}
}
