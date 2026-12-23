<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Exceptions;

defined( 'ABSPATH' ) || exit;

use RuntimeException;
use Techimium\SoloBooking\Core\Http\Response;

class ValidationException extends RuntimeException {

	/** @var array<string, string> */
	private array $errors;

	/** @param array<string, string> $errors field key => message */
	public function __construct( string $message, array $errors = array() ) {
		parent::__construct( $message, Response::UNPROCESSABLE_ENTITY );
		$this->errors = $errors;
	}

	/** @return array<string, string> */
	public function errors(): array {
		return $this->errors;
	}
}
