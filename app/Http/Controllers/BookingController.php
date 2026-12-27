<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\BookingFiltersRequest;
use Techimium\SoloBooking\App\Http\Requests\StoreBookingRequest;
use Techimium\SoloBooking\App\Http\Resources\BookingResource;
use Techimium\SoloBooking\App\Services\Booking\BookingAgenda;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * Bookings in the owner's admin.
 *
 * @since 1.0.0
 */
class BookingController {

	/**
	 * Changes bookings.
	 *
	 * @since 1.0.0
	 * @var BookingService
	 */
	private BookingService $bookings;

	/**
	 * Reads bookings.
	 *
	 * @since 1.0.0
	 * @var BookingAgenda
	 */
	private BookingAgenda $agenda;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingService $bookings Changes bookings.
	 * @param BookingAgenda  $agenda   Reads bookings.
	 */
	public function __construct( BookingService $bookings, BookingAgenda $agenda ) {
		$this->bookings = $bookings;
		$this->agenda   = $agenda;
	}

	/**
	 * List bookings.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingFiltersRequest $request The request.
	 * @return Response
	 */
	public function index( BookingFiltersRequest $request ): Response {
		$filters = $request->toDto();
		$page    = $this->agenda->page( $filters, $request->pagination(), $request->locate() );

		return Response::success( array_merge( BookingResource::page( $page ), $this->agenda->overview( $filters->nowUtc ) ) );
	}

	/**
	 * Show a booking.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Taken from the URL.
	 * @return Response
	 */
	public function show( int $id ): Response {
		return BookingResource::make( $this->agenda->find( $id ) )->response();
	}

	/**
	 * Create a booking.
	 *
	 * @since 1.0.0
	 *
	 * @param StoreBookingRequest $request The request.
	 * @return Response
	 */
	public function store( StoreBookingRequest $request ): Response {
		$booking = $this->bookings->createFromAdmin( $request->toDto() );

		return BookingResource::make( $booking )->response( __( 'Booking has been created', 'solo-booking' ), Response::CREATED );
	}

	/**
	 * Edit a booking.
	 *
	 * @since 1.0.0
	 *
	 * @param int                 $id      Taken from the URL.
	 * @param StoreBookingRequest $request The request.
	 * @return Response
	 */
	public function update( int $id, StoreBookingRequest $request ): Response {
		$this->bookings->updateFromAdmin( $id, $request->toDto() );

		return BookingResource::make( $this->agenda->find( $id ) )->response( __( 'Booking has been updated', 'solo-booking' ) );
	}

	/**
	 * Record a cash payment as received.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Taken from the URL.
	 * @return Response
	 */
	public function markPaid( int $id ): Response {
		$booking = $this->bookings->markPaid( $id );

		return BookingResource::make( $booking )->response( __( 'Payment has been marked as received', 'solo-booking' ) );
	}

	/**
	 * Record what was left of the price as received in cash.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Taken from the URL.
	 * @return Response
	 */
	public function recordBalance( int $id ): Response {
		return BookingResource::make( $this->bookings->recordBalance( $id ) )->response( __( 'Balance recorded', 'solo-booking' ) );
	}

	/**
	 * Cancel a booking.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Taken from the URL.
	 * @return Response
	 */
	public function cancel( int $id ): Response {
		$this->bookings->cancel( $id );

		return Response::success( [], __( 'Booking has been cancelled', 'solo-booking' ) );
	}

	/**
	 * Delete a booking.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Taken from the URL.
	 * @return Response
	 */
	public function destroy( int $id ): Response {
		$this->bookings->delete( $id );

		return Response::success( [], __( 'Booking has been deleted', 'solo-booking' ) );
	}
}
