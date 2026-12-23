<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\FormRequest;

/**
 * A month of times for the owner's booking editor.
 *
 * @since 1.0.0
 */
class AdminSlotsRequest extends FormRequest {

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
			'month'              => __( 'Month', 'solo-booking' ),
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
			'booking_type_id'    => [ 'nullable', 'integer' ],
			'month'              => [ 'nullable' ],
			'exclude_booking_id' => [ 'nullable', 'integer' ],
		];
	}

	/**
	 * Get the month as Y-m, or null for the current one.
	 *
	 * @since 1.0.0
	 *
	 * @return string|null
	 */
	public function month(): ?string {
		return $this->string( 'month' ) ?: null;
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

	/**
	 * Check the format of the month.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 * @throws ValidationException When it is not Y-m.
	 */
	protected function passedValidation(): void {
		if ( $this->has( 'month' ) && ! preg_match( '/^\d{4}-\d{2}$/', $this->string( 'month' ) ) ) {
			throw new ValidationException( esc_html__( 'Month must be in YYYY-MM format.', 'solo-booking' ) );
		}
	}
}
