<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Http\FormRequest;

class NextSlotRequest extends FormRequest {

	public function labels(): array {
		return array(
			'booking_type_id'    => __( 'Service', 'solo-booking' ),
			'after'              => __( 'Date', 'solo-booking' ),
			'exclude_booking_id' => __( 'Booking', 'solo-booking' ),
		);
	}

	public function rules(): array {
		return array(
			'booking_type_id'    => array( 'required', 'integer' ),
			'after'              => array( 'required', 'date' ),
			'exclude_booking_id' => array( 'nullable', 'integer' ),
		);
	}
}
