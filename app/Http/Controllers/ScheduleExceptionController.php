<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\ScheduleExceptionRequest;
use Techimium\SoloBooking\App\Http\Resources\ScheduleExceptionResource;
use Techimium\SoloBooking\App\Services\Schedule\ScheduleExceptionService;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * Time off and extra hours.
 *
 * @since 1.0.0
 */
class ScheduleExceptionController {

	/**
	 * Reads and changes exceptions.
	 *
	 * @since 1.0.0
	 * @var ScheduleExceptionService
	 */
	private ScheduleExceptionService $exceptions;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param ScheduleExceptionService $exceptions Reads and changes exceptions.
	 */
	public function __construct( ScheduleExceptionService $exceptions ) {
		$this->exceptions = $exceptions;
	}

	/**
	 * List exceptions.
	 *
	 * @since 1.0.0
	 *
	 * @return Response
	 */
	public function index(): Response {
		return Response::success( ScheduleExceptionResource::collection( $this->exceptions->all() ) );
	}

	/**
	 * Add an exception.
	 *
	 * @since 1.0.0
	 *
	 * @param ScheduleExceptionRequest $request The request.
	 * @return Response
	 */
	public function store( ScheduleExceptionRequest $request ): Response {
		$exception = $this->exceptions->create( $request->toDto() );

		return Response::success( [ 'id' => $exception->id ], __( 'Schedule exception saved', 'solo-booking' ), Response::CREATED );
	}

	/**
	 * Remove an exception.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Taken from the URL.
	 * @return Response
	 */
	public function destroy( int $id ): Response {
		$this->exceptions->delete( $id );

		return Response::success( [], __( 'Schedule exception removed', 'solo-booking' ) );
	}
}
