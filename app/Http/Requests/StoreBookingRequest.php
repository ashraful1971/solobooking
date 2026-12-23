<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Http\FormRequest;

class StoreBookingRequest extends FormRequest {

	public function labels(): array {
		return [
			'booking_type_id' => __( 'Service', 'solo-booking' ),
			'name'            => __( 'Name', 'solo-booking' ),
			'phone'           => __( 'Phone', 'solo-booking' ),
			'email'           => __( 'Email', 'solo-booking' ),
			'date'            => __( 'Date', 'solo-booking' ),
			'start_time'      => __( 'Time', 'solo-booking' ),
			'description'     => __( 'Notes', 'solo-booking' ),
			'status'          => __( 'Status', 'solo-booking' ),
			'payment_status'  => __( 'Payment status', 'solo-booking' ),
		];
	}

	public function rules(): array {
		return [
			'booking_type_id' => [ 'required', 'integer', 'exists:sb_booking_types,id' ],
			'name'            => [ 'required', 'max:150' ],
			'phone'           => [ 'required', 'max:30' ],
			'email'           => [ 'required', 'email', 'max:254' ],
			'description'     => [ 'nullable', 'max:2000' ],
			'date'            => [ 'required', 'date' ],
			'start_time'      => [ 'required', 'slot_start' ],
			'status'          => [ 'nullable', 'in:pending,approved,rejected,cancelled,expired' ],
			'payment_status'  => [ 'nullable', 'in:unpaid,paid' ],
		];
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
