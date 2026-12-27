<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\DTOs\AdminBookingData;
use Techimium\SoloBooking\App\Support\Questions;
use Techimium\SoloBooking\Core\Http\FormRequest;

/**
 * A booking the owner creates or edits.
 *
 * @since 1.0.0
 */
class StoreBookingRequest extends FormRequest {

	/**
	 * Get the translated field names used in validation messages.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string>
	 */
	public function labels(): array {
		return [
			'booking_type_id' => __( 'Service', 'solo-booking' ),
			'name'            => __( 'Name', 'solo-booking' ),
			'phone'           => __( 'Phone', 'solo-booking' ),
			'email'           => __( 'Email', 'solo-booking' ),
			'description'     => __( 'Notes', 'solo-booking' ),
			'date'            => __( 'Date', 'solo-booking' ),
			'start_time'      => __( 'Time', 'solo-booking' ),
			'status'          => __( 'Status', 'solo-booking' ),
			'payment_status'  => __( 'Payment status', 'solo-booking' ),
			'notify_customer' => __( 'Notify customer', 'solo-booking' ),
			'answers'         => __( 'Answers', 'solo-booking' ),
		];
	}

	/**
	 * Get the sanitizer of the fields that need their own.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,callable>
	 */
	public function filters(): array {
		return [
			'email'   => [ $this, 'trimEmail' ],
			'answers' => [ Questions::class, 'sanitizeAnswers' ],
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
			'booking_type_id' => [ 'required', 'integer', 'exists:sb_booking_types,id' ],
			'name'            => [ 'required', 'max:150' ],
			'phone'           => [ 'required', 'max:30' ],
			'email'           => [ 'required', 'email', 'max:254' ],
			'description'     => [ 'nullable', 'max:2000' ],
			'date'            => [ 'required', 'date' ],
			'start_time'      => [ 'required', 'slot_start' ],
			'status'          => [ 'nullable', 'in:' . implode( ',', BookingStatus::ALL ) ],
			'payment_status'  => [ 'nullable', 'in:unpaid,paid' ],
			'notify_customer' => [ 'nullable', 'boolean' ],
			'answers'         => [ 'nullable', 'array' ],
		];
	}

	/**
	 * Get the booking to store.
	 *
	 * @since 1.0.0
	 *
	 * @return AdminBookingData
	 */
	public function toDto(): AdminBookingData {
		return AdminBookingData::fromArray( $this->validated() );
	}

	/**
	 * Accept the notes under the booking form's name for them.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	protected function prepareForValidation(): void {
		if ( $this->has( 'message' ) && ! $this->has( 'description' ) ) {
			$this->input['description'] = $this->input( 'message' );
		} elseif ( array_key_exists( 'description', $this->input ) ) {
			// A null clears the notes; leaving the field out keeps them.
			$this->input['description'] = $this->input( 'description', '' );
		}
	}
}
