<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Exceptions;

defined( 'ABSPATH' ) || exit;

use RuntimeException;
use Techimium\SoloBooking\Core\Http\Response;

class ModelNotFoundException extends RuntimeException {

	public function __construct( string $message ) {
		parent::__construct( $message, Response::NOT_FOUND );
	}
}
