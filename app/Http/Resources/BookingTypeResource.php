<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\Core\Http\JsonResource;

/**
 * A service.
 *
 * @since 1.0.0
 */
class BookingTypeResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,mixed>
	 */
	public function toArray(): array {
		/** @var BookingType $bookingType */
		$bookingType = $this->resource;

		$fields = [
			'id'             => $bookingType->id,
			'name'           => $bookingType->name,
			'description'    => $bookingType->description,
			'price'          => $bookingType->price,
			'duration'       => $bookingType->duration,
			'deposit_type'   => $bookingType->deposit_type,
			'deposit_amount' => $bookingType->deposit_amount,
			'buffer_time'    => $bookingType->buffer_time,
			'active'         => $bookingType->active,
			'tile_color'     => $bookingType->tile_color,
			'questions'      => $bookingType->questions ?? [],
			'created_at'     => $bookingType->created_at,
			'updated_at'     => $bookingType->updated_at,
		];

		// Only lists count the bookings.
		if ( isset( $bookingType->bookings_count ) ) {
			$fields['bookings_count'] = $bookingType->bookings_count;
		}

		return $fields;
	}
}
