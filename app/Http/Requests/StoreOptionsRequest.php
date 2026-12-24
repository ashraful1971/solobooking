<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use DateTimeZone;
use Exception;
use Techimium\SoloBooking\App\Constants\FormDesign;
use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Support\EmailTemplates;
use Techimium\SoloBooking\App\Support\Money;
use Techimium\SoloBooking\App\Support\StripeKeys;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\FormRequest;
use Techimium\SoloBooking\Core\Support\WallClock;

/**
 * Settings to store. Names that are not editable are ignored.
 *
 * @since 1.0.0
 */
class StoreOptionsRequest extends FormRequest {

	/**
	 * Settings holding a number of hours.
	 *
	 * @since 1.0.0
	 */
	private const HOURS = [ OptionName::REMINDER_HOURS, OptionName::CANCEL_CUTOFF_HOURS ];

	/**
	 * Whole-number booking rules => [min, max]: notice in hours, advance in days, buffers in minutes.
	 *
	 * @since 1.0.0
	 */
	private const RULE_LIMITS = [
		OptionName::MIN_NOTICE    => [ 0, 720 ],
		OptionName::MAX_ADVANCE   => [ 1, 366 ],
		OptionName::BUFFER_BEFORE => [ 0, 240 ],
		OptionName::BUFFER_AFTER  => [ 0, 240 ],
	];

	/**
	 * Weekday names used in the weekly hours.
	 *
	 * @since 1.0.0
	 */
	private const DAYS = [ 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday' ];

	/**
	 * Longest email subject kept.
	 *
	 * @since 1.0.0
	 */
	private const EMAIL_SUBJECT_MAX = 200;

	/**
	 * Longest email message kept.
	 *
	 * @since 1.0.0
	 */
	private const EMAIL_MESSAGE_MAX = 2000;

	/**
	 * Get the editable names; their values are checked in prepareForValidation().
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string[]>
	 */
	public function rules(): array {
		return array_fill_keys( array_merge( OptionName::EDITABLE, EmailTemplates::optionNames() ), [] );
	}

	/**
	 * Get the sanitizers.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,callable>
	 */
	public function filters(): array {
		$filters = [];

		foreach ( array_keys( $this->rules() ) as $name ) {
			$filters[ $name ] = fn ( $value ) => $this->clean( $name, $value );
		}

		return $filters;
	}

	/**
	 * Check every value as it was sent, so a rejected request changes nothing.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 * @throws ValidationException When a value is not allowed; carries one message per field.
	 */
	protected function prepareForValidation(): void {
		$input  = $this->all();
		$errors = [];

		if ( array_key_exists( OptionName::FORM_DESIGN, $input ) && FormDesign::sanitize( $input[ OptionName::FORM_DESIGN ] ) === null ) {
			$errors[ OptionName::FORM_DESIGN ] = __( 'Choose one of the available form designs.', 'solo-booking' );
		}

		if ( array_key_exists( OptionName::CURRENCY, $input ) && ! $this->isAllowedCurrency( $input[ OptionName::CURRENCY ] ) ) {
			$errors[ OptionName::CURRENCY ] = __( 'Choose one of the supported currencies.', 'solo-booking' );
		}

		if ( array_key_exists( OptionName::BUSINESS_TIMEZONE, $input ) && ! $this->isTimezone( $input[ OptionName::BUSINESS_TIMEZONE ] ) ) {
			$errors[ OptionName::BUSINESS_TIMEZONE ] = __( 'Choose a valid timezone.', 'solo-booking' );
		}

		$modes = [ 'business', 'customer' ];
		if ( array_key_exists( OptionName::TIMEZONE_MODE, $input ) && ! in_array( $input[ OptionName::TIMEZONE_MODE ], $modes, true ) ) {
			$errors[ OptionName::TIMEZONE_MODE ] = __( 'Choose how times are shown to clients.', 'solo-booking' );
		}

		foreach ( [ OptionName::ADMIN_EMAIL, OptionName::REPLY_TO_EMAIL ] as $key ) {
			if ( array_key_exists( $key, $input ) && ! $this->isEmailOrEmpty( $input[ $key ] ) ) {
				$errors[ $key ] = __( 'Enter a valid email address.', 'solo-booking' );
			}
		}

		if ( array_key_exists( OptionName::REDIRECT_URL, $input ) && ! $this->isSiteUrlOrEmpty( $input[ OptionName::REDIRECT_URL ] ) ) {
			$errors[ OptionName::REDIRECT_URL ] = sprintf(
				/* translators: %s: example page address on the owner's own site */
				__( 'Redirect URL must be a full link to a page on this site, like %s', 'solo-booking' ),
				home_url( '/thank-you/' )
			);
		}

		foreach ( self::RULE_LIMITS as $key => [ $min, $max ] ) {
			if ( array_key_exists( $key, $input ) && ! $this->isWholeNumberWithin( $input[ $key ], $min, $max ) ) {
				$errors[ $key ] = sprintf(
					/* translators: 1: smallest allowed number, 2: largest allowed number */
					__( 'Enter a whole number from %1$d to %2$d.', 'solo-booking' ),
					$min,
					$max
				);
			}
		}

		if ( array_key_exists( OptionName::AVAILABILITY, $input ) && ! $this->isWeeklyHours( $input[ OptionName::AVAILABILITY ] ) ) {
			$errors[ OptionName::AVAILABILITY ] = __( 'Each day needs valid hours that end after they start and do not overlap.', 'solo-booking' );
		}

		foreach ( StripeKeys::FIELDS as $key ) {
			$error = array_key_exists( $key, $input ) ? StripeKeys::shapeError( $key, is_string( $input[ $key ] ) ? $input[ $key ] : '-' ) : null;
			if ( $error !== null ) {
				$errors[ $key ] = $error;
			}
		}

		if ( $errors ) {
			// phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- the field map is JSON for the REST client, never HTML.
			throw new ValidationException( esc_html( (string) reset( $errors ) ), $errors );
		}
	}

	/**
	 * Amounts have two minor digits everywhere, so only those currencies can be chosen. A value
	 * already stored before this check is kept when it is sent back unchanged.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $value The value as it was sent.
	 * @return bool
	 */
	private function isAllowedCurrency( $value ): bool {
		if ( ! is_string( $value ) ) {
			return false;
		}

		$code = strtoupper( trim( $value ) );

		return isset( Money::SYMBOLS[ $code ] ) || strtoupper( (string) Option::get( OptionName::CURRENCY ) ) === $code;
	}

	/**
	 * Check for a timezone PHP knows: a name, or an offset such as +02:00, which WordPress also allows.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $value The value as it was sent.
	 * @return bool
	 */
	private function isTimezone( $value ): bool {
		try {
			return is_string( $value ) && ( new DateTimeZone( trim( $value ) ) )->getName() !== '';
		} catch ( Exception $e ) {
			return false;
		}
	}

	/**
	 * Check for a whole number between two limits.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $value The value as it was sent.
	 * @param int   $min   Smallest allowed value.
	 * @param int   $max   Largest allowed value.
	 * @return bool
	 */
	private function isWholeNumberWithin( $value, int $min, int $max ): bool {
		if ( is_int( $value ) ) {
			$value = (string) $value;
		}

		return is_string( $value ) && preg_match( '/^\d{1,6}$/', $value ) === 1 && (int) $value >= $min && (int) $value <= $max;
	}

	/**
	 * Weekday => list of `{start, end}` ranges (JSON or decoded); a missing day is closed.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $value The value as it was sent.
	 * @return bool
	 */
	private function isWeeklyHours( $value ): bool {
		$hours = is_string( $value ) ? json_decode( $value, true ) : $value;
		if ( ! is_array( $hours ) || ( $hours && array_values( $hours ) === $hours ) ) {
			return false;
		}

		foreach ( $hours as $day => $ranges ) {
			if ( ! in_array( $day, self::DAYS, true ) || WallClock::ranges( $ranges ) === null ) {
				return false;
			}
		}

		return true;
	}

	/**
	 * Check for an email address or an empty value.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $value The value as it was sent.
	 * @return bool
	 */
	private function isEmailOrEmpty( $value ): bool {
		$value = is_string( $value ) ? trim( $value ) : null;

		return $value === '' || ( $value !== null && is_email( $value ) !== false );
	}

	/**
	 * The booking form only follows a redirect to this site, so anything else is
	 * refused here instead of being saved and silently ignored.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $url The address as it was sent.
	 * @return bool
	 */
	private function isSiteUrlOrEmpty( $url ): bool {
		$url = is_string( $url ) ? trim( $url ) : '';
		if ( $url === '' ) {
			return true;
		}

		$scheme = strtolower( (string) wp_parse_url( $url, PHP_URL_SCHEME ) );
		$host   = wp_parse_url( $url, PHP_URL_HOST );

		return filter_var( $url, FILTER_VALIDATE_URL )
			&& in_array( $scheme, [ 'http', 'https' ], true )
			&& wp_parse_url( get_site_url(), PHP_URL_HOST ) === $host;
	}

	/**
	 * Turn a value into the string that is stored.
	 *
	 * @since 1.0.0
	 *
	 * @param string $key   One of the OptionName constants or an email text.
	 * @param mixed  $value The value as it was sent.
	 * @return string
	 */
	private function clean( string $key, $value ): string {
		if ( is_array( $value ) ) {
			return (string) wp_json_encode( map_deep( $value, static fn ( $leaf ) => sanitize_text_field( (string) $leaf ) ) );
		}

		if ( $key === OptionName::FORM_DESIGN ) {
			return (string) FormDesign::sanitize( $value );
		}

		if ( $key === OptionName::CURRENCY ) {
			return strtoupper( sanitize_text_field( (string) $value ) );
		}

		if ( $key === OptionName::REDIRECT_URL ) {
			return esc_url_raw( (string) $value );
		}

		if ( in_array( $key, self::HOURS, true ) ) {
			return (string) max( 0, min( 720, (int) $value ) );
		}

		if ( $key === OptionName::ALLOW_CUSTOMER_CANCEL ) {
			return in_array( (string) $value, [ '0', 'false', '' ], true ) ? '0' : '1';
		}

		if ( in_array( $key, EmailTemplates::optionNames(), true ) ) {
			return substr( $key, -8 ) === '_subject'
				? mb_substr( sanitize_text_field( (string) $value ), 0, self::EMAIL_SUBJECT_MAX )
				: mb_substr( sanitize_textarea_field( (string) $value ), 0, self::EMAIL_MESSAGE_MAX );
		}

		return sanitize_text_field( (string) $value );
	}
}
