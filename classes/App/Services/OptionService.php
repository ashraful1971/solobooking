<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Support\EmailTemplates;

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
	);

	/** Secrets are write-only: never returned to the browser, never overwritten with an empty value. */
	private const SECRETS = array( 'stripe_secret_key', 'stripe_webhook_secret' );

	private const URLS = array( 'redirect_url' );

	private const HOURS = array( 'reminder_hours', 'cancel_cutoff_hours' );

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

	/** Store the allowed keys of $input; everything else is ignored. */
	public function save( array $input ): void {
		if ( array_key_exists( 'redirect_url', $input ) ) {
			$this->assertRedirectUrl( $input['redirect_url'] );
		}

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

	/**
	 * The booking form only follows a redirect to this site, so anything else is
	 * refused here instead of being saved and silently ignored.
	 *
	 * @param mixed $url
	 * @throws ValidationException
	 */
	private function assertRedirectUrl( $url ): void {
		$url = is_string( $url ) ? trim( $url ) : '';
		if ( '' === $url ) {
			return;
		}

		$scheme = strtolower( (string) wp_parse_url( $url, PHP_URL_SCHEME ) );
		$host   = wp_parse_url( $url, PHP_URL_HOST );

		$valid = filter_var( $url, FILTER_VALIDATE_URL )
			&& in_array( $scheme, array( 'http', 'https' ), true )
			&& wp_parse_url( get_site_url(), PHP_URL_HOST ) === $host;

		if ( ! $valid ) {
			throw new ValidationException(
				esc_html(
					sprintf(
						/* translators: %s: example page address on the owner's own site */
						__( 'Redirect URL must be a full link to a page on this site, like %s', 'solo-booking' ),
						home_url( '/thank-you/' )
					)
				)
			);
		}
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
