<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;
use Techimium\SoloBooking\Enums\BookingStatus;

class DashboardController {

	public function index( Request $request ): Response {
		global $wpdb;

		$bookingsTable     = Booking::tableName();
		$bookingTypesTable = BookingType::tableName();

		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- table names from model constants
		$upcomingBookings = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT b.name AS name, b.start_time AS start_time, b.end_time AS end_time, b.date AS date, b.status AS status, bt.name AS service
				 FROM %i AS b
				 INNER JOIN %i AS bt ON b.booking_type_id = bt.id
				 ORDER BY b.date ASC, b.start_time ASC
				 LIMIT 10',
				$bookingsTable,
				$bookingTypesTable
			)
		);

		$data = array(
			'total_bookings'    => Booking::query()->count(),
			'approved_bookings' => Booking::query()->where( 'status', BookingStatus::APPROVED )->count(),
			'pending_bookings'  => Booking::query()->where( 'status', BookingStatus::PENDING )->count(),
			'total_revenue'     => Booking::query()->where( 'status', BookingStatus::APPROVED )->sum( 'amount' ),
			'upcoming_bookings' => $upcomingBookings,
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
