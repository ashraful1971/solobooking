<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

class ScheduleExceptionRequest extends FormRequest {

	public function rules(): array {
		return array(
			'type'       => array( 'required', 'in:block,open' ),
			'date'       => array( 'required', 'date' ),
			'start_time' => array( 'nullable' ),
			'end_time'   => array( 'nullable' ),
			'title'      => array( 'nullable' ),
		);
	}
}
