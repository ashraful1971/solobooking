<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\BookingTypeListRequest;
use Techimium\SoloBooking\App\Http\Requests\BookingTypeRequest;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Services\BookingType\BookingTypeService;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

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
		$list = ( new BookingTypeListRequest() )->validate( $request->all() );

		$page = BookingType::query()
			->status( $list['status'] )
			->matching( $list['search'] )
			->with_count( 'bookings' )
			->sort_by( $list['sort'], $list['direction'] )
			->paginate( $list['page'], $list['per_page'] );

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => array_merge( $page, $this->bookingTypes->listContext() ),
			),
			Response::OK
		);
	}

	public function store( Request $request ): Response {
		$data = ( new BookingTypeRequest() )->validate( $request->get_body() );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Service has been created', 'solo-booking' ),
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
				'message' => __( 'Service has been updated', 'solo-booking' ),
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
					? __( 'Service archived — it has existing bookings.', 'solo-booking' )
					: __( 'Service has been deleted', 'solo-booking' ),
				'data'    => array( 'archived' => $archived ),
			),
			Response::OK
		);
	}
}
