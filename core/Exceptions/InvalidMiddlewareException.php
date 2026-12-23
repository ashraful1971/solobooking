<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Exceptions;

defined( 'ABSPATH' ) || exit;

use Exception;

/**
 * Exception thrown when an invalid or non-existent middleware is used.
 */
class InvalidMiddlewareException extends Exception {

	// Custom logic can be added here if needed.
}
