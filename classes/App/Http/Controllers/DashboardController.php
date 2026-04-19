<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\QueryBuilder;
use Techimium\SoloBooking\Core\Response;
use Techimium\SoloBooking\Enums\BookingStatus;

class DashboardController {

	public function index( Request $request ): Response {
		// @todo: replace hard coded table names
		$data = array(
			'total_bookings'    => Booking::query()->count(),
			'approved_bookings' => Booking::query()->where( 'status', BookingStatus::APPROVED )->count(),
			'pending_bookings'  => Booking::query()->where( 'status', BookingStatus::PENDING )->count(),
			'total_revenue'     => Booking::query()->where( 'status', BookingStatus::APPROVED )->sum( 'amount' ),
			'upcoming_bookings' => QueryBuilder::query()
				->table( 'sb_bookings as bookings' )
				->inner_join( 'sb_booking_types as booking_type', 'bookings.booking_type_id', 'booking_type.id' )
				->select( array( 'bookings.name as name', 'bookings.start_time as start_time', 'bookings.end_time as end_time', 'bookings.date as date', 'bookings.status as status', 'booking_type.name as service' ) )
				->limit( 10 )
				->get(),
		);

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $data,
			),
			Response::OK
		);
	}
}
