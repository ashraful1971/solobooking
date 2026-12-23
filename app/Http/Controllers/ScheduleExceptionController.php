<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\ScheduleExceptionRequest;
use Techimium\SoloBooking\App\Services\Schedule\ScheduleExceptionService;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

class ScheduleExceptionController {

	private ScheduleExceptionService $exceptions;

	public function __construct( ScheduleExceptionService $exceptions ) {
		$this->exceptions = $exceptions;
	}

	public function index( Request $request ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->exceptions->all(),
			),
			Response::OK
		);
	}

	public function store( Request $request ): Response {
		$data      = ( new ScheduleExceptionRequest() )->validate( $request->get_body() );
		$exception = $this->exceptions->create( $data );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Schedule exception saved', 'solo-booking' ),
				'data'    => array( 'id' => $exception->id ),
			),
			Response::CREATED
		);
	}

	public function destroy( Request $request ): Response {
		$this->exceptions->delete( (int) $request->id );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Schedule exception removed', 'solo-booking' ),
				'data'    => array(),
			),
			Response::OK
		);
	}
}
