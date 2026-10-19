<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

class PublicBookingRequest extends FormRequest {

	public function rules(): array {
		return array(
			'booking_type_id' => array(
				'required',
				'integer',
				'exists:sb_booking_types,id',
				'active:sb_booking_types',
			),
			'name'            => array( 'required', 'max:150' ),
			'phone'           => array( 'required', 'max:30' ),
			'email'           => array( 'required', 'email', 'max:254' ),
			'date'            => array( 'required', 'date' ),
			'start_time'      => array( 'required', 'time_range' ),
			'payment_method'  => array( 'nullable', 'in:stripe,cash' ),
			'customer_tz'     => array( 'nullable', 'timezone' ),
		);
	}
}
