<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Http\FormRequest;

/**
 * A search for the next day with an open time.
 *
 * @since 1.0.0
 */
class NextSlotRequest extends FormRequest {

	/**
	 * Get the translated field names used in validation messages.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string>
	 */
	public function labels(): array {
		return [
			'booking_type_id'    => __( 'Service', 'solo-booking' ),
			'after'              => __( 'Date', 'solo-booking' ),
			'exclude_booking_id' => __( 'Booking', 'solo-booking' ),
		];
	}

	/**
	 * Get the validation rules.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string[]>
	 */
	public function rules(): array {
		return [
			'booking_type_id'    => [ 'required', 'integer' ],
			'after'              => [ 'required', 'date' ],
			'exclude_booking_id' => [ 'nullable', 'integer' ],
		];
	}

	/**
	 * Get the booking whose own time counts as free, when moving it.
	 *
	 * @since 1.0.0
	 *
	 * @return int|null
	 */
	public function excludedBookingId(): ?int {
		$id = $this->integer( 'exclude_booking_id' );

		return $id > 0 ? $id : null;
	}
}
