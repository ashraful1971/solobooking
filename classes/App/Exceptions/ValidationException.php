<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Exceptions;

defined( 'ABSPATH' ) || exit;

use RuntimeException;
use Techimium\SoloBooking\Core\Response;

class ValidationException extends RuntimeException {

	public function __construct( string $message ) {
		parent::__construct( $message, Response::UNPROCESSABLE_ENTITY );
	}
}
