<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\Enums\PaymentStatus;

/**
 * Figures for the admin dashboard. Timestamps in the tables (created_at,
 * updated_at, *_utc) are UTC; "days" are business-local days.
 */
class DashboardService {

	private const TREND_DAYS = 7;

	private TimezoneService $tz;

	private SetupService $setup;

	public function __construct( TimezoneService $tz, SetupService $setup ) {
		$this->tz    = $tz;
		$this->setup = $setup;
	}

	public function summary(): array {
		$today  = new DateTimeImmutable( 'now', $this->tz->getBusinessTimezone() );
		$counts = Booking::countsByStatus();
		$trends = $this->trends( $today );

		return array(
			'total_bookings'    => array_sum( $counts ),
			'approved_bookings' => $counts[ BookingStatus::APPROVED ] ?? 0,
			'pending_bookings'  => $counts[ BookingStatus::PENDING ] ?? 0,
			'total_revenue'     => array_sum( $trends['revenue'] ),
			'upcoming_bookings' => $this->upcomingBookings(),
			'today_bookings'    => $this->todayBookings( $today->format( 'Y-m-d' ) ),
			'trends'            => $trends,
			'setup'             => $this->setup->status(),
		);
	}

	private function upcomingBookings(): array {
		$bookings = Booking::holdingSlot()
			->with( 'bookingType' )
			->where( 'start_utc', '>=', gmdate( 'Y-m-d H:i:s' ) )
			->order_by( 'start_utc', 'ASC' )
			->limit( 10 )
			->get();

		return array_map( array( $this, 'present' ), $bookings );
	}

	private function todayBookings( string $todayLocal ): array {
		$bookings = Booking::holdingSlot()
			->with( 'bookingType' )
			->where_date( 'start_local', $todayLocal )
			->order_by( 'start_utc', 'ASC' )
			->get();

		return array_map( array( $this, 'present' ), $bookings );
	}

	private function present( Booking $booking ): array {
		$type = $booking->bookingType;

		return array(
			'id'          => $booking->id,
			'name'        => $booking->name,
			'amount'      => $booking->amount,
			'start_local' => $booking->start_local,
			'end_local'   => $booking->end_local,
			'status'      => $booking->status,
			'service'     => $type ? $type->name : null,
			'duration'    => $type ? $type->duration : null,
		);
	}

	/**
	 * Per business-local day for the last seven days, oldest first, zero-filled:
	 * bookings created, and money kept (completed payments less partial refunds, in
	 * cents) — a payment counts on the day it was completed.
	 */
	private function trends( DateTimeImmutable $today ): array {
		$days = array();
		for ( $i = self::TREND_DAYS - 1; $i >= 0; $i-- ) {
			$days[] = $today->modify( "-{$i} day" )->format( 'Y-m-d' );
		}

		$windowStart = ( new DateTimeImmutable( $days[0] . ' 00:00:00', $this->tz->getBusinessTimezone() ) )
			->setTimezone( new DateTimeZone( 'UTC' ) )
			->format( 'Y-m-d H:i:s' );

		$bookings = array_fill_keys( $days, 0 );
		$revenue  = array_fill_keys( $days, 0 );

		foreach ( Booking::query()->select( array( 'created_at' ) )->where( 'created_at', '>=', $windowStart )->get() as $booking ) {
			$bookings[ $this->localDay( $booking->created_at ) ] += 1;
		}

		$payments = Payment::query()
			->select( array( 'amount', 'data', 'updated_at' ) )
			->where( 'status', PaymentStatus::COMPLETED )
			->where( 'updated_at', '>=', $windowStart )
			->get();

		foreach ( $payments as $payment ) {
			$data      = is_array( $payment->data ) ? $payment->data : array();
			$refunded  = (int) ( $data['amount_refunded'] ?? 0 );
			$completed = (string) ( $data['paid_at'] ?? $payment->updated_at );

			if ( $completed >= $windowStart ) {
				$revenue[ $this->localDay( $completed ) ] += $payment->amount - $refunded;
			}
		}

		return array(
			'bookings' => array_values( $bookings ),
			'revenue'  => array_values( $revenue ),
		);
	}

	private function localDay( string $utcTimestamp ): string {
		return ( new DateTimeImmutable( $utcTimestamp, new DateTimeZone( 'UTC' ) ) )
			->setTimezone( $this->tz->getBusinessTimezone() )
			->format( 'Y-m-d' );
	}
}
