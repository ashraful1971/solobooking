<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Exceptions;

defined( 'ABSPATH' ) || exit;

use RuntimeException;

/**
 * The payment gateway refused a request or could not be reached. The message is for the log: it names
 * the gateway's error code, never its text, which can quote a key. The HTTP status is kept apart from
 * the exception code, so the REST API answers with its generic error.
 *
 * @since 1.0.0
 */
class PaymentGatewayException extends RuntimeException {

	/**
	 * HTTP status of the answer, 0 when there was none.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	private int $status;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param string $message Text for the log.
	 * @param int    $status  HTTP status of the answer, 0 when there was none.
	 */
	public function __construct( string $message, int $status = 0 ) {
		parent::__construct( $message );

		$this->status = $status;
	}

	/**
	 * Whether the saved keys no longer reach this payment: revoked, removed or of another account.
	 * Trying again cannot help; any other failure may pass.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function lostAccess(): bool {
		return in_array( $this->status, [ 401, 403, 404 ], true );
	}

	/**
	 * Get the HTTP status of the answer, 0 when the gateway could not be reached.
	 *
	 * @since 1.0.0
	 *
	 * @return int
	 */
	public function status(): int {
		return $this->status;
	}
}
