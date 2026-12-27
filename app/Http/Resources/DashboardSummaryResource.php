<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\Core\Http\JsonResource;

/**
 * The dashboard's opening data: today, what is next, and what needs the owner.
 *
 * @since 1.0.0
 */
class DashboardSummaryResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function toArray(): array {
		$summary = $this->resource;

		$summary['today_bookings']     = DashboardBookingResource::collection( $summary['today_bookings'] );
		$summary['upcoming_bookings']  = DashboardBookingResource::collection( $summary['upcoming_bookings'] );
		$summary['attention']['items'] = array_map(
			static fn ( Booking $booking ) => DashboardBookingResource::make( $booking )->toArray()
				+ [ 'reason' => $booking->status === BookingStatus::PENDING ? 'pending' : 'cash_due' ],
			$summary['attention']['items']
		);

		return $summary;
	}
}
