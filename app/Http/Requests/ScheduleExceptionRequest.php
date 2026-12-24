<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\ExceptionType;
use Techimium\SoloBooking\App\DTOs\ScheduleExceptionData;
use Techimium\SoloBooking\Core\Http\FormRequest;

/**
 * Time off or extra hours the owner adds.
 *
 * @since 1.0.0
 */
class ScheduleExceptionRequest extends FormRequest {

	/**
	 * Get the translated field names used in validation messages.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string>
	 */
	public function labels(): array {
		return [
			'type'       => __( 'Type', 'solo-booking' ),
			'date'       => __( 'Date', 'solo-booking' ),
			'start_time' => __( 'Start time', 'solo-booking' ),
			'end_time'   => __( 'End time', 'solo-booking' ),
			'title'      => __( 'Title', 'solo-booking' ),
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
			'type'       => [ 'required', 'in:' . ExceptionType::BLOCK . ',' . ExceptionType::OPEN ],
			'date'       => [ 'required', 'date' ],
			'start_time' => [ 'nullable' ],
			'end_time'   => [ 'nullable' ],
			'title'      => [ 'nullable' ],
		];
	}

	/**
	 * Get the exception to store.
	 *
	 * @since 1.0.0
	 *
	 * @return ScheduleExceptionData
	 */
	public function toDto(): ScheduleExceptionData {
		return new ScheduleExceptionData(
			$this->string( 'type' ),
			$this->string( 'date' ),
			$this->string( 'start_time' ) ?: null,
			$this->string( 'end_time' ) ?: null,
			$this->has( 'title' ) ? $this->string( 'title' ) : null
		);
	}
}
