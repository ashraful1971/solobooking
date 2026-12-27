<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\DTOs\BookingConfirmation;
use Techimium\SoloBooking\Core\Http\JsonResource;

/**
 * What the booking form gets back after booking.
 *
 * @since 1.0.0
 */
class BookingConfirmationResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,mixed>
	 */
	public function toArray(): array {
		/** @var BookingConfirmation $confirmation */
		$confirmation = $this->resource;
		$booking      = $confirmation->booking;

		return [
			'booking_id'    => $booking->id,
			'client_secret' => $confirmation->clientSecret,
			'status'        => $booking->status,
			'manage_token'  => $confirmation->manageToken,
			'start_utc'     => str_replace( ' ', 'T', $booking->start_utc ) . 'Z',
			'end_utc'       => str_replace( ' ', 'T', $booking->end_utc ) . 'Z',
		];
	}
}
