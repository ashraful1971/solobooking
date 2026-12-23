<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\HoursPreviewRequest;
use Techimium\SoloBooking\App\Services\Schedule\BusinessHours;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

class HoursPreviewController {

	private BusinessHours $hours;

	private TimezoneService $tz;

	public function __construct( BusinessHours $hours, TimezoneService $tz ) {
		$this->hours = $hours;
		$this->tz    = $tz;
	}

	public function store( Request $request ): Response {
		$body  = $request->get_body();
		$input = ( new HoursPreviewRequest() )->validate( is_array( $body ) ? $body : array() );
		$range = Period::between( $input['dates'][0], end( $input['dates'] ), $this->tz );
		$all   = $this->hours->preview( $range, $input['weekly'], $input['staged'], $input['skip'] );

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => array_intersect_key( $all, array_flip( $input['dates'] ) ),
			),
			Response::OK
		);
	}
}
