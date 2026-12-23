<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Exceptions;

defined( 'ABSPATH' ) || exit;

use Stripe\Exception\ExceptionInterface as StripeException;
use Techimium\SoloBooking\Core\Http\Response;
use Techimium\SoloBooking\Core\Support\Log;
use Throwable;

class ApiExceptionHandler {

	public static function getResponse( Throwable $exception ): Response {
		if ( $exception instanceof ValidationException ) {
			return Response::error(
				self::clientMessage( $exception ),
				Response::UNPROCESSABLE_ENTITY,
				array_map( [ self::class, 'decode' ], $exception->errors() )
			);
		}

		if ( $exception instanceof ModelNotFoundException ) {
			return Response::error( self::clientMessage( $exception ), Response::NOT_FOUND );
		}

		$status = (int) $exception->getCode();

		if ( self::isDeliberate( $exception, $status ) ) {
			$code = $status < 500 && method_exists( $exception, 'errorCode' ) ? $exception->errorCode() : null;

			return Response::error( self::clientMessage( $exception ), $status, [], $code );
		}

		Log::error( sprintf( '%s: %s', get_class( $exception ), $exception->getMessage() ) );

		return Response::error( __( 'Something went wrong. Please try again.', 'solo-booking' ), Response::INTERNAL_SERVER_ERROR );
	}

	private static function clientMessage( Throwable $exception ): string {
		return self::decode( $exception->getMessage() );
	}

	private static function decode( string $message ): string {
		return html_entity_decode( $message, ENT_QUOTES, 'UTF-8' );
	}

	/**
	 * Only messages we wrote for the client are shown: 4xx exceptions thrown on
	 * purpose by plugin code, and the 503 "server busy" lock timeout. Everything
	 * else (database errors, SDK errors, bugs) can carry internals and stays in the log.
	 */
	private static function isDeliberate( Throwable $exception, int $status ): bool {
		if ( $exception instanceof StripeException ) {
			return false;
		}

		return ( $status >= 400 && $status <= 499 ) || 503 === $status;
	}
}
