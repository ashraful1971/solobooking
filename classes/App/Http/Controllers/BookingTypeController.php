<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\BookingTypeRequest;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Services\BookingTypeService;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;

class BookingTypeController {

	private BookingTypeService $bookingTypes;

	public function __construct( BookingTypeService $bookingTypes ) {
		$this->bookingTypes = $bookingTypes;
	}

	public function all_booking_types( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => BookingType::offered()->all(),
			),
			Response::OK
		);
	}

	public function index( Request $request ): Response {
		$page = (int) ( $request->page ?? 1 );

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => BookingType::query()->paginate( $page ),
			),
			Response::OK
		);
	}

	public function store( Request $request ): Response {
		$data = ( new BookingTypeRequest() )->validate( $request->get_body() );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking type has been created', 'solo-booking' ),
				'data'    => $this->bookingTypes->create( $data ),
			),
			Response::CREATED
		);
	}

	public function show( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => BookingType::findOrFail( (int) $request->id ),
			),
			Response::OK
		);
	}

	public function update( Request $request ): Response {
		$data = ( new BookingTypeRequest() )->validate( $request->get_body() );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking type has been updated', 'solo-booking' ),
				'data'    => $this->bookingTypes->update( (int) $request->id, $data ),
			),
			Response::OK
		);
	}

	public function destroy( Request $request ): Response {
		$archived = $this->bookingTypes->delete( (int) $request->id );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => $archived
					? __( 'Booking type archived — it has existing bookings.', 'solo-booking' )
					: __( 'Booking type has been deleted', 'solo-booking' ),
				'data'    => array(),
			),
			Response::OK
		);
	}
}
