<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Http\FormRequest;

class PublicBookingRequest extends FormRequest {

	public function labels(): array {
		return [
			'booking_type_id' => __( 'Service', 'solo-booking' ),
			'name'            => __( 'Name', 'solo-booking' ),
			'phone'           => __( 'Phone', 'solo-booking' ),
			'email'           => __( 'Email', 'solo-booking' ),
			'date'            => __( 'Date', 'solo-booking' ),
			'start_time'      => __( 'Time', 'solo-booking' ),
			'payment_method'  => __( 'Payment method', 'solo-booking' ),
			'customer_tz'     => __( 'Time zone', 'solo-booking' ),
		];
	}

	public function rules(): array {
		return [
			'booking_type_id' => [
				'required',
				'integer',
				'exists:sb_booking_types,id',
				'active:sb_booking_types',
			],
			'name'            => [ 'required', 'max:150' ],
			'phone'           => [ 'required', 'max:30' ],
			'email'           => [ 'required', 'email', 'max:254' ],
			'date'            => [ 'required', 'date' ],
			'start_time'      => [ 'required', 'time_range' ],
			'payment_method'  => [ 'nullable', 'in:stripe,cash' ],
			'customer_tz'     => [ 'nullable', 'timezone' ],
		];
	}
}
