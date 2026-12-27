<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Settings\LayoutPreferences;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\FormRequest;

/**
 * Layout preferences to change.
 *
 * @since 1.0.0
 */
class PreferenceRequest extends FormRequest {

	/**
	 * Get the validation rules.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string[]>
	 */
	public function rules(): array {
		return array_fill_keys( array_keys( LayoutPreferences::DEFAULTS ), [] );
	}

	/**
	 * Accept real booleans only, so a stored preference never changes type.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 * @throws ValidationException When a value is not a boolean.
	 */
	protected function passedValidation(): void {
		foreach ( $this->validated() as $value ) {
			if ( ! is_bool( $value ) ) {
				throw new ValidationException( esc_html__( 'Layout preferences must be true or false.', 'solo-booking' ) );
			}
		}
	}
}
