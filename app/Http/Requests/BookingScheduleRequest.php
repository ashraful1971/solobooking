<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Booking\BookingScheduleService;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\FormRequest;

class BookingScheduleRequest extends FormRequest {

	public function labels(): array {
		return array(
			'from' => __( 'From', 'solo-booking' ),
			'to'   => __( 'To', 'solo-booking' ),
		);
	}

	public function rules(): array {
		return array(
			'from' => array( 'required', 'date' ),
			'to'   => array( 'required', 'date' ),
		);
	}

	/** @return array{from: string, to: string} */
	public function validate( array $data ): array {
		$valid = parent::validate( $data );
		$days  = (int) ( ( strtotime( $valid['to'] . ' UTC' ) - strtotime( $valid['from'] . ' UTC' ) ) / DAY_IN_SECONDS ) + 1;

		if ( $days < 1 ) {
			throw new ValidationException( esc_html__( 'The end date must be on or after the start date.', 'solo-booking' ) );
		}

		if ( $days > BookingScheduleService::MAX_DAYS ) {
			/* translators: %d: maximum number of days. */
			throw new ValidationException( esc_html( sprintf( __( 'The schedule can cover at most %d days.', 'solo-booking' ), BookingScheduleService::MAX_DAYS ) ) );
		}

		return array(
			'from' => $valid['from'],
			'to'   => $valid['to'],
		);
	}
}
