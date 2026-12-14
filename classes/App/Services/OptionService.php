<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Option;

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
		foreach ( $input as $key => $value ) {
			$key = sanitize_key( (string) $key );

			if ( ! in_array( $key, self::ALLOWED, true ) ) {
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

		return sanitize_text_field( (string) $value );
	}

	private function sanitizeRecursive( array $value ): array {
		foreach ( $value as $k => $v ) {
			$value[ $k ] = is_array( $v ) ? $this->sanitizeRecursive( $v ) : sanitize_text_field( (string) $v );
		}

		return $value;
	}
}
