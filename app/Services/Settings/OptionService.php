<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Settings;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\FormDesign;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\App\Support\EmailTemplates;
use Techimium\SoloBooking\App\Support\Money;
use Techimium\SoloBooking\App\Support\StripeKeys;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Support\WallClock;

/**
 * Reads and writes the owner's settings. Only the keys listed in ALLOWED can be
 * written, so the options endpoint cannot be used to store arbitrary rows.
 */
class OptionService {

	private const ALLOWED = array(
		'name',
		'business_name',
		'admin_email',
		'bio',
		'business_timezone',
		'timezone_mode',
		'currency',
		'min_notice',
		'max_advance',
		'buffer_before',
		'buffer_after',
		'availability',
		'accept_cash',
		'stripe_publishable_key',
		'stripe_secret_key',
		'stripe_webhook_secret',
		'reply_to_email',
		'success_message',
		'redirect_url',
		'notif_new_booking',
		'reminder_hours',
		'allow_customer_cancel',
		'cancel_cutoff_hours',
		'form_design',
	);

	/** Secrets are write-only: never returned to the browser, never overwritten with an empty value. */
	private const SECRETS = array( 'stripe_secret_key', 'stripe_webhook_secret' );

	private const URLS = array( 'redirect_url' );

	private const HOURS = array( 'reminder_hours', 'cancel_cutoff_hours' );

	/** Whole-number booking rules => [min, max]: notice in hours, advance in days, buffers in minutes. */
	private const RULE_LIMITS = array(
		'min_notice'    => array( 0, 720 ),
		'max_advance'   => array( 1, 366 ),
		'buffer_before' => array( 0, 240 ),
		'buffer_after'  => array( 0, 240 ),
	);

	private const DAYS = array( 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday' );

	private const EMAIL_SUBJECT_MAX = 200;

	private const EMAIL_MESSAGE_MAX = 2000;

	private SlotService $slotService;

	public function __construct( SlotService $slotService ) {
		$this->slotService = $slotService;
	}

	/** @return Option[] */
	public function all(): array {
		return array_map( array( $this, 'redact' ), Option::query()->get() );
	}

	public function find( int $id ): Option {
		return $this->redact( Option::findOrFail( $id ) );
	}

	public function hasStripeSecret(): bool {
		return (bool) Option::get( 'stripe_secret_key' );
	}

	public function hasStripeWebhookSecret(): bool {
		return (bool) Option::get( 'stripe_webhook_secret' );
	}

	/**
	 * Store the allowed keys of $input; everything else is ignored. Every key is
	 * validated first, so a rejected request writes nothing.
	 *
	 * @throws ValidationException
	 */
	public function save( array $input ): void {
		$this->validate( $input );

		foreach ( $input as $key => $value ) {
			$key = sanitize_key( (string) $key );

			if ( ! in_array( $key, self::ALLOWED, true ) && ! $this->isEmailContent( $key ) ) {
				continue;
			}

			$value = $this->sanitize( $key, $value );

			if ( '' === $value && in_array( $key, self::SECRETS, true ) ) {
				continue;
			}

			Option::set( $key, $value );
		}

		$this->slotService->flushCache();
	}

	/** @throws ValidationException */
	private function validate( array $input ): void {
		$errors = array();

		if ( array_key_exists( 'form_design', $input ) && null === FormDesign::sanitize( $input['form_design'] ) ) {
			$errors['form_design'] = __( 'Choose one of the available form designs.', 'solo-booking' );
		}

		if ( array_key_exists( 'currency', $input ) && ! $this->isAllowedCurrency( $input['currency'] ) ) {
			$errors['currency'] = __( 'Choose one of the supported currencies.', 'solo-booking' );
		}

		$modes = array( 'business', 'customer' );
		if ( array_key_exists( 'timezone_mode', $input ) && ! in_array( $input['timezone_mode'], $modes, true ) ) {
			$errors['timezone_mode'] = __( 'Choose how times are shown to clients.', 'solo-booking' );
		}

		foreach ( array( 'admin_email', 'reply_to_email' ) as $key ) {
			if ( array_key_exists( $key, $input ) && ! $this->isEmailOrEmpty( $input[ $key ] ) ) {
				$errors[ $key ] = __( 'Enter a valid email address.', 'solo-booking' );
			}
		}

		if ( array_key_exists( 'redirect_url', $input ) && ! $this->isSiteUrlOrEmpty( $input['redirect_url'] ) ) {
			$errors['redirect_url'] = sprintf(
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

		if ( array_key_exists( 'availability', $input ) && ! $this->isWeeklyHours( $input['availability'] ) ) {
			$errors['availability'] = __( 'Each day needs valid hours that end after they start and do not overlap.', 'solo-booking' );
		}

		foreach ( StripeKeys::FIELDS as $key ) {
			$error = array_key_exists( $key, $input ) ? StripeKeys::shapeError( $key, is_string( $input[ $key ] ) ? $input[ $key ] : '-' ) : null;
			if ( null !== $error ) {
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
	 * @param mixed $value
	 */
	private function isAllowedCurrency( $value ): bool {
		if ( ! is_string( $value ) ) {
			return false;
		}

		$code = strtoupper( trim( $value ) );

		return isset( Money::SYMBOLS[ $code ] ) || strtoupper( (string) Option::get( 'currency' ) ) === $code;
	}

	/** @param mixed $value */
	private function isWholeNumberWithin( $value, int $min, int $max ): bool {
		if ( is_int( $value ) ) {
			$value = (string) $value;
		}

		return is_string( $value ) && 1 === preg_match( '/^\d{1,6}$/', $value ) && (int) $value >= $min && (int) $value <= $max;
	}

	/**
	 * Weekday => list of `{start, end}` ranges (JSON or decoded); a missing day is closed.
	 *
	 * @param mixed $value
	 */
	private function isWeeklyHours( $value ): bool {
		$hours = is_string( $value ) ? json_decode( $value, true ) : $value;
		if ( ! is_array( $hours ) || ( $hours && array_values( $hours ) === $hours ) ) {
			return false;
		}

		foreach ( $hours as $day => $ranges ) {
			if ( ! in_array( $day, self::DAYS, true ) || null === WallClock::ranges( $ranges ) ) {
				return false;
			}
		}

		return true;
	}

	/** @param mixed $value */
	private function isEmailOrEmpty( $value ): bool {
		$value = is_string( $value ) ? trim( $value ) : null;

		return '' === $value || ( null !== $value && false !== is_email( $value ) );
	}

	/**
	 * The booking form only follows a redirect to this site, so anything else is
	 * refused here instead of being saved and silently ignored.
	 *
	 * @param mixed $url
	 */
	private function isSiteUrlOrEmpty( $url ): bool {
		$url = is_string( $url ) ? trim( $url ) : '';
		if ( '' === $url ) {
			return true;
		}

		$scheme = strtolower( (string) wp_parse_url( $url, PHP_URL_SCHEME ) );
		$host   = wp_parse_url( $url, PHP_URL_HOST );

		return filter_var( $url, FILTER_VALIDATE_URL )
			&& in_array( $scheme, array( 'http', 'https' ), true )
			&& wp_parse_url( get_site_url(), PHP_URL_HOST ) === $host;
	}

	private function isEmailContent( string $key ): bool {
		foreach ( EmailTemplates::KINDS as $kind ) {
			if ( "email_{$kind}_subject" === $key || "email_{$kind}_message" === $key ) {
				return true;
			}
		}

		return false;
	}

	private function redact( Option $option ): Option {
		if ( in_array( $option->name, self::SECRETS, true ) ) {
			$option->value = '';
		}

		return $option;
	}

	/**
	 * @param mixed $value
	 */
	private function sanitize( string $key, $value ): string {
		if ( is_array( $value ) ) {
			return (string) wp_json_encode( $this->sanitizeRecursive( $value ) );
		}

		if ( 'form_design' === $key ) {
			return (string) FormDesign::sanitize( $value );
		}

		if ( 'currency' === $key ) {
			return strtoupper( sanitize_text_field( (string) $value ) );
		}

		if ( in_array( $key, self::URLS, true ) ) {
			return esc_url_raw( (string) $value );
		}

		if ( in_array( $key, self::HOURS, true ) ) {
			return (string) max( 0, min( 720, (int) $value ) );
		}

		if ( 'allow_customer_cancel' === $key ) {
			return in_array( (string) $value, array( '0', 'false', '' ), true ) ? '0' : '1';
		}

		if ( $this->isEmailContent( $key ) ) {
			return '_subject' === substr( $key, -8 )
				? mb_substr( sanitize_text_field( (string) $value ), 0, self::EMAIL_SUBJECT_MAX )
				: mb_substr( sanitize_textarea_field( (string) $value ), 0, self::EMAIL_MESSAGE_MAX );
		}

		return sanitize_text_field( (string) $value );
	}

	private function sanitizeRecursive( array $value ): array {
		foreach ( $value as $k => $v ) {
			$value[ $k ] = is_array( $v ) ? $this->sanitizeRecursive( $v ) : sanitize_text_field( (string) $v );
		}

		return $value;
	}
}
