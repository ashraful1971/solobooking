<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Exceptions;

defined( 'ABSPATH' ) || exit;

use RuntimeException;

/** The requested time was taken or stopped being offered; the client can recover by picking another. */
class SlotUnavailableException extends RuntimeException {

	public function __construct( string $message, int $status = 409 ) {
		parent::__construct( $message, $status );
	}

	public function errorCode(): string {
		return 'slot_unavailable';
	}
}
