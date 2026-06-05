<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

use Techimium\SoloBooking\App\Http\Requests\BookingTypeRequest;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;

class BookingTypeController {

	public function all_booking_types( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => BookingType::query()->all(),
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
		$data = BookingType::query()->create( $data );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking type has been created', 'solo-booking' ),
				'data'    => $data,
			),
			Response::CREATED
		);
	}

	public function show( Request $request ): Response {
		$data = BookingType::query()->find( (int) $request->id );

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $data,
			),
			Response::OK
		);
	}

	public function update( Request $request ): Response {
		$id   = (int) $request->id;
		$data = ( new BookingTypeRequest() )->validate( $request->get_body() );

		BookingType::query()->where( 'id', $id )->update( $data );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking type has been updated', 'solo-booking' ),
				'data'    => $data,
			),
			Response::OK
		);
	}

	public function destroy( Request $request ): Response {
		BookingType::query()->where( 'id', (int) $request->id )->delete();

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Booking type has been deleted', 'solo-booking' ),
				'data'    => array(),
			),
			Response::OK
		);
	}
}
