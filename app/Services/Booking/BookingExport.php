<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\DTOs\BookingFilters;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Money;
use Techimium\SoloBooking\Core\Support\Csv;

class BookingExport {

	private const CHUNK = 500;

	/** @return array{filename: string, csv: string, count: int} Rows in the agenda list's order. */
	public function csv( BookingFilters $filters ): array {
		$currency = BusinessProfile::currency();
		$rows     = array();

		Booking::query()
			->filtered( $filters )
			->with( array( 'payment', 'bookingType' ) )
			->chunk(
				self::CHUNK,
				function ( array $bookings ) use ( &$rows, $currency ) {
					foreach ( $bookings as $booking ) {
						$rows[] = $this->row( $booking, $currency );
					}
				}
			);

		return array(
			'filename' => 'solo-booking-bookings-' . gmdate( 'Y-m-d' ) . '.csv',
			'csv'      => Csv::build( $this->header(), $rows ),
			'count'    => count( $rows ),
		);
	}

	/** @return array<int,int|string|null> */
	private function row( Booking $booking, string $currency ): array {
		$payment = $booking->payment;

		return array(
			$booking->id,
			$booking->bookingType ? $booking->bookingType->name : '',
			$booking->name,
			$booking->email,
			$booking->phone,
			substr( $booking->start_local, 0, 10 ),
			substr( $booking->start_local, 11, 5 ),
			substr( $booking->end_local, 11, 5 ),
			$booking->business_tz,
			BookingStatus::label( $booking->status ),
			$currency,
			Money::toDecimal( (int) $booking->amount ),
			Money::toDecimal( (int) $booking->paid_amount ),
			$payment ? $payment->method : '',
			$payment ? $payment->status : '',
			$booking->description,
			$booking->created_at,
		);
	}

	/** @return string[] */
	private function header(): array {
		return array(
			__( 'Booking ID', 'solo-booking' ),
			__( 'Service', 'solo-booking' ),
			__( 'Customer', 'solo-booking' ),
			__( 'Email', 'solo-booking' ),
			__( 'Phone', 'solo-booking' ),
			__( 'Date', 'solo-booking' ),
			__( 'Start', 'solo-booking' ),
			__( 'End', 'solo-booking' ),
			__( 'Timezone', 'solo-booking' ),
			__( 'Status', 'solo-booking' ),
			__( 'Currency', 'solo-booking' ),
			__( 'Price', 'solo-booking' ),
			__( 'Paid', 'solo-booking' ),
			__( 'Payment method', 'solo-booking' ),
			__( 'Payment status', 'solo-booking' ),
			__( 'Notes', 'solo-booking' ),
			__( 'Booked at (UTC)', 'solo-booking' ),
		);
	}
}
