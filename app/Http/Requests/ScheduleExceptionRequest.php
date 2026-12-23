<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Http\FormRequest;

class ScheduleExceptionRequest extends FormRequest {

	public function labels(): array {
		return array(
			'type'       => __( 'Type', 'solo-booking' ),
			'date'       => __( 'Date', 'solo-booking' ),
			'start_time' => __( 'Start time', 'solo-booking' ),
			'end_time'   => __( 'End time', 'solo-booking' ),
			'title'      => __( 'Title', 'solo-booking' ),
		);
	}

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
