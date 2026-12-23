<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Exceptions;

defined( 'ABSPATH' ) || exit;

use Stripe\Exception\ExceptionInterface as StripeException;
use Techimium\SoloBooking\Core\Http\Response;
use Techimium\SoloBooking\Core\Support\Log;
use Throwable;

/**
 * Turns exceptions into API responses.
 *
 * @since 1.0.0
 */
class ApiExceptionHandler {

	/**
	 * Create the response, logging what the client must not see.
	 *
	 * @since 1.0.0
	 *
	 * @param Throwable $exception The exception.
	 * @return Response
	 */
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

	/**
	 * Get the message to show.
	 *
	 * @since 1.0.0
	 *
	 * @param Throwable $exception The exception.
	 * @return string
	 */
	private static function clientMessage( Throwable $exception ): string {
		return self::decode( $exception->getMessage() );
	}

	/**
	 * Undo the HTML escaping of an exception's message; JSON needs none.
	 *
	 * @since 1.0.0
	 *
	 * @param string $message Escaped message.
	 * @return string
	 */
	private static function decode( string $message ): string {
		return html_entity_decode( $message, ENT_QUOTES, 'UTF-8' );
	}

	/**
	 * Only messages we wrote for the client are shown: 4xx exceptions thrown on
	 * purpose by plugin code, and the 503 "server busy" lock timeout. Everything
	 * else (database errors, SDK errors, bugs) can carry internals and stays in the log.
	 *
	 * @since 1.0.0
	 *
	 * @param Throwable $exception The exception.
	 * @param int       $status    HTTP status code of the response.
	 * @return bool
	 */
	private static function isDeliberate( Throwable $exception, int $status ): bool {
		if ( $exception instanceof StripeException ) {
			return false;
		}

		return ( $status >= 400 && $status <= 499 ) || 503 === $status;
	}
}
