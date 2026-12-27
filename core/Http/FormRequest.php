<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Http;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Validation\Validator;

/**
 * A request that sanitizes and validates itself before the controller runs.
 *
 * Type-hint a subclass in a controller method and the router resolves it:
 * filters() cleans the input, rules() checks it, passedValidation() checks what
 * a single-field rule cannot. The controller only ever sees fields listed in rules().
 *
 * @since 1.0.0
 */
abstract class FormRequest extends Request {

	/**
	 * Get the validation rules: field => list of rules (see Validator).
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string[]>
	 */
	abstract public function rules(): array;

	/**
	 * Get the sanitizers: field => callable. Fields without one use sanitize_text_field().
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,callable>
	 */
	public function filters(): array {
		return [];
	}

	/**
	 * Get the translated field names used in validation messages.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string>
	 */
	public function labels(): array {
		return [];
	}

	/**
	 * Sanitize and validate the input. The router calls this once, before the controller.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 * @throws ValidationException When the input breaks a rule.
	 */
	public function validateResolved(): void {
		$this->prepareForValidation();

		$this->input = $this->sanitize( array_intersect_key( $this->input, $this->rules() ) );
		$validator   = Validator::make( $this->input, $this->rules(), $this->labels() );

		if ( $validator->failed() ) {
			throw new ValidationException( esc_html( $validator->message() ) );
		}

		$this->passedValidation();
	}

	/**
	 * Get the sanitized fields that were sent.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,mixed>
	 */
	public function validated(): array {
		return $this->input;
	}

	/**
	 * Adjust the raw input before it is sanitized, e.g. to rename a field.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	protected function prepareForValidation(): void {}

	/**
	 * Check conditions that span several fields. Throw a ValidationException to reject.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	protected function passedValidation(): void {}

	/**
	 * Run each field through its filter.
	 *
	 * @since 1.0.0
	 *
	 * @param array<string,mixed> $input Raw input.
	 * @return array<string,mixed>
	 */
	private function sanitize( array $input ): array {
		$filters = $this->filters();

		foreach ( $input as $field => $value ) {
			if ( isset( $filters[ $field ] ) ) {
				$input[ $field ] = call_user_func( $filters[ $field ], $value );
			} elseif ( is_string( $value ) ) {
				$input[ $field ] = sanitize_text_field( $value );
			} elseif ( is_array( $value ) ) {
				$input[ $field ] = map_deep( $value, [ $this, 'sanitizeLeaf' ] );
			}
		}

		return $input;
	}

	/**
	 * Sanitize a value nested in an array, keeping numbers and booleans as they are.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $value Nested value.
	 * @return mixed
	 */
	public function sanitizeLeaf( $value ) {
		return is_string( $value ) ? sanitize_text_field( $value ) : $value;
	}

	/**
	 * Filter for an email field that has the `email` rule: trims it and changes nothing else, because
	 * sanitize_text_field() can turn one valid address into another ("a%ab@b.co" into "a@b.co").
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $value Value as it was sent.
	 * @return mixed
	 */
	public function trimEmail( $value ) {
		return is_string( $value ) ? trim( $value ) : $value;
	}
}
