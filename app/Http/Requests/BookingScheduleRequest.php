<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Booking\BookingScheduleService;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\FormRequest;
use function Techimium\SoloBooking\app;

/**
 * The days the week panel shows.
 *
 * @since 1.0.0
 */
class BookingScheduleRequest extends FormRequest {

	/**
	 * Get the translated field names used in validation messages.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string>
	 */
	public function labels(): array {
		return [
			'from' => __( 'From', 'solo-booking' ),
			'to'   => __( 'To', 'solo-booking' ),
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
			'from' => [ 'required', 'date' ],
			'to'   => [ 'required', 'date' ],
		];
	}

	/**
	 * Get the days to show.
	 *
	 * @since 1.0.0
	 *
	 * @return Period
	 */
	public function period(): Period {
		return Period::between( $this->string( 'from' ), $this->string( 'to' ), app( TimezoneService::class ) );
	}

	/**
	 * Check that the range runs forward and is short enough.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 * @throws ValidationException When it is not.
	 */
	protected function passedValidation(): void {
		$days = (int) ( ( strtotime( $this->string( 'to' ) . ' UTC' ) - strtotime( $this->string( 'from' ) . ' UTC' ) ) / DAY_IN_SECONDS ) + 1;

		if ( $days < 1 ) {
			throw new ValidationException( esc_html__( 'The end date must be on or after the start date.', 'solo-booking' ) );
		}

		if ( $days > BookingScheduleService::MAX_DAYS ) {
			/* translators: %d: maximum number of days. */
			throw new ValidationException( esc_html( sprintf( __( 'The schedule can cover at most %d days.', 'solo-booking' ), BookingScheduleService::MAX_DAYS ) ) );
		}
	}
}
