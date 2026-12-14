<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\BookingTypeRequest;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Services\SlotService;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;

class BookingTypeController {

	private SlotService $slotService;

	public function __construct( SlotService $slotService ) {
		$this->slotService = $slotService;
	}

	public function all_booking_types( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => BookingType::query()->where( 'active', 1 )->all(),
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
		$this->slotService->flushCache();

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
		$this->slotService->flushCache();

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
		$id = (int) $request->id;

		// A type with bookings is archived (active = 0) rather than deleted, so the
		// foreign key holds and historical bookings keep their reference.
		if ( Booking::query()->where( 'booking_type_id', $id )->count() > 0 ) {
			BookingType::query()->where( 'id', $id )->update( array( 'active' => 0 ) );
			$message = __( 'Booking type archived — it has existing bookings.', 'solo-booking' );
		} else {
			BookingType::query()->where( 'id', $id )->delete();
			$message = __( 'Booking type has been deleted', 'solo-booking' );
		}

		$this->slotService->flushCache();

		return Response::create()->json(
			array(
				'success' => true,
				'message' => $message,
				'data'    => array(),
			),
			Response::OK
		);
	}
}
