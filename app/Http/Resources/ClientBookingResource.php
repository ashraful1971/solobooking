<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\Core\Http\JsonResource;

/**
 * A booking in a client's history.
 *
 * @since 1.0.0
 */
class ClientBookingResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function toArray(): array {
		/** @var Booking $booking */
		$booking = $this->resource;

		return array_merge( BookingResource::make( $booking )->toArray(), [ 'upcoming' => $booking->isUpcoming() ] );
	}
}
