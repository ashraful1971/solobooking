<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Services\TimezoneService;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;
use Techimium\SoloBooking\Enums\BookingStatus;

class DashboardController {

	private TimezoneService $tzService;

	public function __construct( TimezoneService $tzService ) {
		$this->tzService = $tzService;
	}

	public function index( Request $request ): Response {
		$today = new DateTimeImmutable( 'now', $this->tzService->getBusinessTimezone() );

		$data = array(
			'total_bookings'    => Booking::query()->count(),
			'approved_bookings' => Booking::query()->where( 'status', BookingStatus::APPROVED )->count(),
			'pending_bookings'  => Booking::query()->where( 'status', BookingStatus::PENDING )->count(),
			'total_revenue'     => Booking::query()->where( 'status', BookingStatus::APPROVED )->sum( 'amount' ),
			'upcoming_bookings' => $this->upcomingBookings(),
			'today_bookings'    => $this->todayBookings( $today->format( 'Y-m-d' ) ),
			'trends'            => $this->trends( $today ),
		);

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $data,
			),
			Response::OK
		);
	}

	private function upcomingBookings(): array {
		global $wpdb;

		return (array) $wpdb->get_results(
			$wpdb->prepare(
				'SELECT b.id AS id, b.name AS name, b.amount AS amount, b.start_local AS start_local,
					b.end_local AS end_local, b.status AS status, bt.name AS service, bt.duration AS duration
				 FROM %i AS b
				 INNER JOIN %i AS bt ON b.booking_type_id = bt.id
				 WHERE b.start_utc >= UTC_TIMESTAMP() AND b.status IN (%s, %s)
				 ORDER BY b.start_utc ASC
				 LIMIT 10',
				Booking::tableName(),
				BookingType::tableName(),
				BookingStatus::APPROVED,
				BookingStatus::PENDING
			)
		);
	}

	private function todayBookings( string $todayLocal ): array {
		global $wpdb;

		return (array) $wpdb->get_results(
			$wpdb->prepare(
				'SELECT b.id AS id, b.name AS name, b.amount AS amount, b.start_local AS start_local,
					b.end_local AS end_local, b.status AS status, bt.name AS service, bt.duration AS duration
				 FROM %i AS b
				 INNER JOIN %i AS bt ON b.booking_type_id = bt.id
				 WHERE DATE(b.start_local) = %s AND b.status IN (%s, %s)
				 ORDER BY b.start_utc ASC',
				Booking::tableName(),
				BookingType::tableName(),
				$todayLocal,
				BookingStatus::APPROVED,
				BookingStatus::PENDING
			)
		);
	}

	/**
	 * Bookings created and paid revenue (cents) per day for the last 7
	 * business-local days, oldest first; empty days are zero-filled.
	 */
	private function trends( DateTimeImmutable $today ): array {
		global $wpdb;

		$days = array();
		for ( $i = 6; $i >= 0; $i-- ) {
			$days[] = $today->modify( "-{$i} day" )->format( 'Y-m-d' );
		}

		$bookings = array_fill_keys( $days, 0 );
		$revenue  = array_fill_keys( $days, 0 );

		$rows = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT DATE(created_at) AS day, COUNT(*) AS bookings, COALESCE(SUM(paid_amount), 0) AS revenue
				 FROM %i
				 WHERE DATE(created_at) >= %s
				 GROUP BY DATE(created_at)',
				Booking::tableName(),
				$days[0]
			),
			ARRAY_A
		);

		foreach ( (array) $rows as $row ) {
			if ( isset( $bookings[ $row['day'] ] ) ) {
				$bookings[ $row['day'] ] = (int) $row['bookings'];
				$revenue[ $row['day'] ]  = (int) $row['revenue'];
			}
		}

		return array(
			'bookings' => array_values( $bookings ),
			'revenue'  => array_values( $revenue ),
		);
	}
}
