<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Exceptions;

defined( 'ABSPATH' ) || exit;

use RuntimeException;

/**
 * The requested time was taken or stopped being offered; the client can recover by picking another.
 *
 * @since 1.0.0
 */
class SlotUnavailableException extends RuntimeException {

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param string $message Translated text for the visitor.
	 * @param int    $status  HTTP status code.
	 */
	public function __construct( string $message, int $status = 409 ) {
		parent::__construct( $message, $status );
	}

	/**
	 * Get the code the booking form reacts to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function errorCode(): string {
		return 'slot_unavailable';
	}
}
