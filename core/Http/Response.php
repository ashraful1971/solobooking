<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Http;

defined( 'ABSPATH' ) || exit;

use stdClass;
use WP_REST_Response;

/**
 * The one JSON shape every endpoint returns: `success`, `message` and `data` or `errors`.
 *
 * @since 1.0.0
 */
final class Response extends WP_REST_Response {

	/**
	 * Request succeeded.
	 *
	 * @since 1.0.0
	 */
	public const OK = 200;

	/**
	 * Something was created.
	 *
	 * @since 1.0.0
	 */
	public const CREATED = 201;

	/**
	 * Request could not be understood.
	 *
	 * @since 1.0.0
	 */
	public const BAD_REQUEST = 400;

	/**
	 * Not allowed.
	 *
	 * @since 1.0.0
	 */
	public const FORBIDDEN = 403;

	/**
	 * Does not exist.
	 *
	 * @since 1.0.0
	 */
	public const NOT_FOUND = 404;

	/**
	 * Clashes with the current state.
	 *
	 * @since 1.0.0
	 */
	public const CONFLICT = 409;

	/**
	 * Input is not valid.
	 *
	 * @since 1.0.0
	 */
	public const UNPROCESSABLE_ENTITY = 422;

	/**
	 * Sent too often.
	 *
	 * @since 1.0.0
	 */
	public const TOO_MANY_REQUESTS = 429;

	/**
	 * Something broke.
	 *
	 * @since 1.0.0
	 */
	public const INTERNAL_SERVER_ERROR = 500;

	/**
	 * Busy; try again.
	 *
	 * @since 1.0.0
	 */
	public const SERVICE_UNAVAILABLE = 503;

	/**
	 * Create a successful response.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed  $data    Payload for `data`.
	 * @param string $message Translated message for the user.
	 * @param int    $status  HTTP status code.
	 * @return self
	 */
	public static function success( $data = [], string $message = '', int $status = self::OK ): self {
		return new self(
			[
				'success' => true,
				'data'    => $data,
				'message' => $message,
			],
			$status
		);
	}

	/**
	 * Create an error response.
	 *
	 * @since 1.0.0
	 *
	 * @param string                  $message Translated message for the user.
	 * @param int                     $status  HTTP status code.
	 * @param array<int|string,mixed> $errors  Details per field.
	 * @param string|null             $code    Machine-readable reason the client may branch on.
	 * @return self
	 */
	public static function error( string $message, int $status = self::BAD_REQUEST, array $errors = [], ?string $code = null ): self {
		$body = [
			'success' => false,
			'errors'  => $errors ? $errors : new stdClass(),
			'message' => $message,
		];

		if ( $code !== null ) {
			$body['code'] = $code;
		}

		return new self( $body, $status );
	}

	/**
	 * Add top-level keys next to `data`.
	 *
	 * @since 1.0.0
	 *
	 * @param array<string,mixed> $extra Keys to add.
	 * @return self
	 */
	public function additional( array $extra ): self {
		$this->set_data( array_merge( $this->get_data(), $extra ) );

		return $this;
	}
}
