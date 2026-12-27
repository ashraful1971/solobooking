<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\DTOs\PublicBookingData;
use Techimium\SoloBooking\App\Support\Questions;
use Techimium\SoloBooking\Core\Http\FormRequest;

/**
 * A booking sent from the booking form.
 *
 * @since 1.0.0
 */
class PublicBookingRequest extends FormRequest {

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
			'description'     => __( 'Message', 'solo-booking' ),
			'date'            => __( 'Date', 'solo-booking' ),
			'start_time'      => __( 'Time', 'solo-booking' ),
			'payment_method'  => __( 'Payment method', 'solo-booking' ),
			'customer_tz'     => __( 'Time zone', 'solo-booking' ),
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
			'booking_type_id' => [ 'required', 'integer', 'exists:sb_booking_types,id', 'active:sb_booking_types' ],
			'name'            => [ 'required', 'max:150' ],
			'phone'           => [ 'required', 'max:30' ],
			'email'           => [ 'required', 'email', 'max:254' ],
			'description'     => [ 'nullable', 'max:2000' ],
			'date'            => [ 'required', 'date' ],
			'start_time'      => [ 'required', 'time_range' ],
			'payment_method'  => [ 'nullable', 'in:' . PaymentMethod::STRIPE . ',' . PaymentMethod::CASH ],
			'customer_tz'     => [ 'nullable', 'timezone' ],
			'answers'         => [ 'nullable', 'array' ],
		];
	}

	/**
	 * Get the booking to make.
	 *
	 * @since 1.0.0
	 *
	 * @return PublicBookingData
	 */
	public function toDto(): PublicBookingData {
		return PublicBookingData::fromArray( $this->validated() );
	}
}
