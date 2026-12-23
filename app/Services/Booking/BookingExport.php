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

/**
 * The bookings CSV: every booking the list matches, in its order.
 *
 * @since 1.0.0
 */
class BookingExport {

	/**
	 * Rows handled per batch.
	 *
	 * @since 1.0.0
	 */
	private const CHUNK = 500;

	/**
	 * Build the file.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingFilters $filters What to include.
	 * @return array{filename: string, csv: string, count: int} Rows in the agenda list's order.
	 */
	public function csv( BookingFilters $filters ): array {
		$currency = BusinessProfile::currency();
		$rows     = [];

		Booking::query()
			->filtered( $filters )
			->with( [ 'payment', 'bookingType' ] )
			->chunk(
				self::CHUNK,
				function ( array $bookings ) use ( &$rows, $currency ) {
					foreach ( $bookings as $booking ) {
						$rows[] = $this->row( $booking, $currency );
					}
				}
			);

		return [
			'filename' => 'solo-booking-bookings-' . gmdate( 'Y-m-d' ) . '.csv',
			'csv'      => Csv::build( $this->header(), $rows ),
			'count'    => count( $rows ),
		];
	}

	/**
	 * Build the cells of one booking.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking  The booking.
	 * @param string  $currency ISO currency code.
	 * @return array<int,int|string|null>
	 */
	private function row( Booking $booking, string $currency ): array {
		$payment = $booking->payment;

		return [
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
		];
	}

	/**
	 * Get the column titles.
	 *
	 * @since 1.0.0
	 *
	 * @return string[]
	 */
	private function header(): array {
		return [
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
		];
	}
}
