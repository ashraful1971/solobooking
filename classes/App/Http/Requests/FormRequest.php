<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Validation;

abstract class FormRequest {

	abstract public function rules(): array;

	/**
	 * Validate $data against the request's rules.
	 * Returns the trimmed, validated data array.
	 *
	 * @throws ValidationException
	 */
	public function validate( array $data ): array {
		$v = Validation::make( $data, $this->rules() );

		if ( $v->failed() ) {
			throw new ValidationException( $v->getMessage() );
		}

		return $v->validatedData();
	}
}
