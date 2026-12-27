<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Exceptions;

defined( 'ABSPATH' ) || exit;

use RuntimeException;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * The record does not exist (404).
 *
 * @since 1.0.0
 */
class ModelNotFoundException extends RuntimeException {

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param string $message Translated text for the user.
	 */
	public function __construct( string $message ) {
		parent::__construct( $message, Response::NOT_FOUND );
	}
}
