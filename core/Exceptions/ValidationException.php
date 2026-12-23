<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Exceptions;

defined( 'ABSPATH' ) || exit;

use RuntimeException;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * The input is not valid (422).
 *
 * @since 1.0.0
 */
class ValidationException extends RuntimeException {

	/**
	 * Field => message.
	 *
	 * @since 1.0.0
	 * @var array<string,
	 */
	private array $errors;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param string                $message Translated text for the user.
	 * @param array<string, string> $errors  field key => message
	 */
	public function __construct( string $message, array $errors = [] ) {
		parent::__construct( $message, Response::UNPROCESSABLE_ENTITY );
		$this->errors = $errors;
	}

	/**
	 * Get the messages by field.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string, string>
	 */
	public function errors(): array {
		return $this->errors;
	}
}
