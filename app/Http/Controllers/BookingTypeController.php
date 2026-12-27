<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\BookingTypeListRequest;
use Techimium\SoloBooking\App\Http\Requests\BookingTypeRequest;
use Techimium\SoloBooking\App\Http\Resources\BookingTypeResource;
use Techimium\SoloBooking\App\Services\BookingType\BookingTypeService;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * Services.
 *
 * @since 1.0.0
 */
class BookingTypeController {

	/**
	 * Reads and changes services.
	 *
	 * @since 1.0.0
	 * @var BookingTypeService
	 */
	private BookingTypeService $bookingTypes;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingTypeService $bookingTypes Reads and changes services.
	 */
	public function __construct( BookingTypeService $bookingTypes ) {
		$this->bookingTypes = $bookingTypes;
	}

	/**
	 * List the services visitors can book.
	 *
	 * @since 1.0.0
	 *
	 * @return Response
	 */
	public function offered(): Response {
		return Response::success( BookingTypeResource::collection( $this->bookingTypes->offered() ) );
	}

	/**
	 * List services.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingTypeListRequest $request The request.
	 * @return Response
	 */
	public function index( BookingTypeListRequest $request ): Response {
		$page = $this->bookingTypes->list( $request->toDto(), $request->pagination() );

		return Response::success( array_merge( BookingTypeResource::page( $page ), $this->bookingTypes->listContext() ) );
	}

	/**
	 * Show a service.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Taken from the URL.
	 * @return Response
	 */
	public function show( int $id ): Response {
		return BookingTypeResource::make( $this->bookingTypes->find( $id ) )->response();
	}

	/**
	 * Create a service.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingTypeRequest $request The request.
	 * @return Response
	 */
	public function store( BookingTypeRequest $request ): Response {
		$bookingType = $this->bookingTypes->create( $request->validated() );

		return BookingTypeResource::make( $bookingType )->response( __( 'Service has been created', 'solo-booking' ), Response::CREATED );
	}

	/**
	 * Edit a service.
	 *
	 * @since 1.0.0
	 *
	 * @param int                $id      Taken from the URL.
	 * @param BookingTypeRequest $request The request.
	 * @return Response
	 */
	public function update( int $id, BookingTypeRequest $request ): Response {
		$bookingType = $this->bookingTypes->update( $id, $request->validated() );

		return BookingTypeResource::make( $bookingType )->response( __( 'Service has been updated', 'solo-booking' ) );
	}

	/**
	 * Delete a service, or archive it when it has bookings.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Taken from the URL.
	 * @return Response
	 */
	public function destroy( int $id ): Response {
		$archived = $this->bookingTypes->delete( $id );
		$message  = $archived
			? __( 'Service archived — it has existing bookings.', 'solo-booking' )
			: __( 'Service has been deleted', 'solo-booking' );

		return Response::success( [ 'archived' => $archived ], $message );
	}
}
