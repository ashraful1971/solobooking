<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Throwable;

class ApiExceptionHandler {

	public static function get_response( Throwable $exception ): Response {
		if ( $exception instanceof ValidationException ) {
			return Response::create()->json(
				array( 'message' => $exception->getMessage() ),
				Response::UNPROCESSABLE_ENTITY,
			);
		}

		$status = (int) $exception->getCode();

		if ( $status < 100 || $status > 599 ) {
			$status = Response::INTERNAL_SERVER_ERROR;
		}

		return Response::create()->json(
			array( 'message' => $exception->getMessage() ),
			$status,
		);
	}
}
