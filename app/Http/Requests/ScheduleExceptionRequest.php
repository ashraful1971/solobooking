<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Http\FormRequest;

class ScheduleExceptionRequest extends FormRequest {

	public function labels(): array {
		return [
			'type'       => __( 'Type', 'solo-booking' ),
			'date'       => __( 'Date', 'solo-booking' ),
			'start_time' => __( 'Start time', 'solo-booking' ),
			'end_time'   => __( 'End time', 'solo-booking' ),
			'title'      => __( 'Title', 'solo-booking' ),
		];
	}

	public function rules(): array {
		return [
			'type'       => [ 'required', 'in:block,open' ],
			'date'       => [ 'required', 'date' ],
			'start_time' => [ 'nullable' ],
			'end_time'   => [ 'nullable' ],
			'title'      => [ 'nullable' ],
		];
	}
}
