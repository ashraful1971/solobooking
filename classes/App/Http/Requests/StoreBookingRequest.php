<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

class StoreBookingRequest extends FormRequest {

	public function rules(): array {
		return array(
			'booking_type_id' => array( 'required', 'integer' ),
			'name'            => array( 'required' ),
			'phone'           => array( 'required' ),
			'email'           => array( 'required', 'email' ),
			'date'            => array( 'required', 'date' ),
			'start_time'      => array( 'required' ),
			'status'          => array( 'nullable', 'in:pending,approved,rejected,cancelled,expired' ),
		);
	}
}
