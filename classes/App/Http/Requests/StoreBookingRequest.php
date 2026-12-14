<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

class StoreBookingRequest extends FormRequest {

	public function rules(): array {
		return array(
			'booking_type_id' => array( 'required', 'integer', 'exists:sb_booking_types,id' ),
			'name'            => array( 'required', 'max:150' ),
			'phone'           => array( 'required', 'max:30' ),
			'email'           => array( 'required', 'email', 'max:254' ),
			'description'     => array( 'nullable', 'max:2000' ),
			'date'            => array( 'required', 'date' ),
			'start_time'      => array( 'required', 'slot_start' ),
			'status'          => array( 'nullable', 'in:pending,approved,rejected,cancelled,expired' ),
			'payment_status'  => array( 'nullable', 'in:unpaid,paid' ),
		);
	}

	public function validate( array $data ): array {
		if ( isset( $data['message'] ) && ! isset( $data['description'] ) ) {
			$data['description'] = $data['message'];
		}

		$validated                    = parent::validate( $data );
		$validated['notify_customer'] = ! empty( $data['notify_customer'] ) && 'false' !== $data['notify_customer'];

		return $validated;
	}
}
