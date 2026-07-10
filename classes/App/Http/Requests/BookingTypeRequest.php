<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

class BookingTypeRequest extends FormRequest {

	public function rules(): array {
		return array(
			'name'           => array( 'required' ),
			'description'    => array( 'nullable', 'max:2000' ),
			'duration'       => array( 'required', 'integer', 'min:1' ),
			'price'          => array( 'nullable', 'numeric' ),
			'deposit_type'   => array( 'nullable', 'in:fixed,percent' ),
			'deposit_amount' => array( 'nullable', 'numeric' ),
			'buffer_time'    => array( 'nullable', 'integer' ),
			'active'         => array( 'nullable', 'integer' ),
		);
	}
}
