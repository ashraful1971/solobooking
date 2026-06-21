<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Exceptions;

defined( 'ABSPATH' ) || exit;

use Exception;

/**
 * Exception thrown when an invalid or non-existent validation rule is used.
 */
class InvalidValidationRuleException extends Exception {

	// Custom logic can be added here if needed.
}
