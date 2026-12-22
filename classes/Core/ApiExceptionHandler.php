<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core;

defined( 'ABSPATH' ) || exit;

use Stripe\Exception\ExceptionInterface as StripeException;
use Techimium\SoloBooking\App\Exceptions\ModelNotFoundException;
use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Throwable;

class ApiExceptionHandler {

	public static function get_response( Throwable $exception ): Response {
		if ( $exception instanceof ValidationException ) {
			return Response::create()->json(
				array(
					'message' => self::clientMessage( $exception ),
					'errors'  => array_map( array( self::class, 'decode' ), $exception->errors() ),
				),
				Response::UNPROCESSABLE_ENTITY,
			);
		}

		if ( $exception instanceof ModelNotFoundException ) {
			return Response::create()->json(
				array( 'message' => self::clientMessage( $exception ) ),
				Response::NOT_FOUND,
			);
		}

		$status = (int) $exception->getCode();

		if ( self::isDeliberate( $exception, $status ) ) {
			$body = array( 'message' => self::clientMessage( $exception ) );

			if ( $status < 500 && method_exists( $exception, 'errorCode' ) ) {
				$body['code'] = $exception->errorCode();
			}

			return Response::create()->json( $body, $status );
		}

		Log::error( sprintf( '%s: %s', get_class( $exception ), $exception->getMessage() ) );

		return Response::create()->json(
			array( 'message' => __( 'Something went wrong. Please try again.', 'solo-booking' ) ),
			Response::INTERNAL_SERVER_ERROR,
		);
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
