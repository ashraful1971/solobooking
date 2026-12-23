<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Exceptions;

defined( 'ABSPATH' ) || exit;

use Exception;

/**
 * Exception thrown when a route action is invalid or improperly defined.
 */
class InvalidRouteActionException extends Exception {

	// You can extend this later with custom message formatting or logging.
}
