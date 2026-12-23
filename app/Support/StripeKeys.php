<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;

/**
 * Stripe key shapes. Mode comes from the prefix, never from a Stripe call, and messages
 * name the expected prefix without echoing the pasted value.
 *
 * @since 1.0.0
 */
final class StripeKeys {


	/**
	 * Settings that hold a Stripe key.
	 *
	 * @since 1.0.0
	 */
	public const FIELDS = [ OptionName::STRIPE_PUBLISHABLE_KEY, OptionName::STRIPE_SECRET_KEY, OptionName::STRIPE_WEBHOOK_SECRET ];

	/**
	 * Setting => pattern its value must match.
	 *
	 * @since 1.0.0
	 */
	private const SHAPES = [
		OptionName::STRIPE_PUBLISHABLE_KEY => '/^pk_(test|live)_[A-Za-z0-9]+$/',
		OptionName::STRIPE_SECRET_KEY      => '/^(sk|rk)_(test|live)_[A-Za-z0-9]+$/',
		OptionName::STRIPE_WEBHOOK_SECRET  => '/^whsec_[A-Za-z0-9+\/=]+$/',
	];

	/**
	 * 'test' or 'live' for a publishable, secret or restricted key; null otherwise.
	 *
	 * @since 1.0.0
	 *
	 * @param string $key Publishable or secret key.
	 * @return string|null
	 */
	public static function mode( string $key ): ?string {
		return preg_match( '/^(?:pk|sk|rk)_(test|live)_/', trim( $key ), $match ) === 1 ? $match[1] : null;
	}

	/**
	 * True when both keys name a mode and the modes differ (a test key with a live one).
	 *
	 * @since 1.0.0
	 *
	 * @param string $publishable Publishable key.
	 * @param string $secret      Secret key.
	 * @return bool
	 */
	public static function modesDiffer( string $publishable, string $secret ): bool {
		$public = self::mode( $publishable );
		$mode   = self::mode( $secret );

		return $public !== null && $mode !== null && $public !== $mode;
	}

	/**
	 * Why $value cannot go in $field, or null when it fits (empty values are not checked here).
	 *
	 * @since 1.0.0
	 *
	 * @param string $field Name of the setting.
	 * @param string $value Key as it was entered.
	 * @return string|null
	 */
	public static function shapeError( string $field, string $value ): ?string {
		$value = trim( $value );
		if ( $value === '' || ! isset( self::SHAPES[ $field ] ) || preg_match( self::SHAPES[ $field ], $value ) === 1 ) {
			return null;
		}

		$belongs = self::fieldOf( $value );

		if ( $field === OptionName::STRIPE_PUBLISHABLE_KEY ) {
			return $belongs === OptionName::STRIPE_SECRET_KEY || $belongs === OptionName::STRIPE_WEBHOOK_SECRET
				? __( 'This is a secret, not a publishable key. Paste the publishable key, which starts with pk_test_ or pk_live_.', 'solo-booking' )
				: __( 'Enter a publishable key that starts with pk_test_ or pk_live_.', 'solo-booking' );
		}

		if ( $field === OptionName::STRIPE_SECRET_KEY ) {
			if ( $belongs === OptionName::STRIPE_PUBLISHABLE_KEY ) {
				return __( 'This is a publishable key. Paste the secret key, which starts with sk_test_ or sk_live_.', 'solo-booking' );
			}

			return $belongs === OptionName::STRIPE_WEBHOOK_SECRET
				? __( 'This is a webhook signing secret. Paste the secret key, which starts with sk_test_ or sk_live_.', 'solo-booking' )
				: __( 'Enter a secret key that starts with sk_test_, sk_live_, rk_test_ or rk_live_.', 'solo-booking' );
		}

		return $belongs !== null && $belongs !== OptionName::STRIPE_WEBHOOK_SECRET
			? __( 'This is an API key. Paste the webhook signing secret, which starts with whsec_.', 'solo-booking' )
			: __( 'Enter a webhook signing secret that starts with whsec_.', 'solo-booking' );
	}

	/**
	 * Get the setting a key belongs in, null when it is not a Stripe key.
	 *
	 * @since 1.0.0
	 *
	 * @param string $value Key as it was entered.
	 * @return string|null
	 */
	private static function fieldOf( string $value ): ?string {
		if ( strpos( $value, 'pk_' ) === 0 ) {
			return OptionName::STRIPE_PUBLISHABLE_KEY;
		}

		if ( strpos( $value, 'sk_' ) === 0 || strpos( $value, 'rk_' ) === 0 ) {
			return OptionName::STRIPE_SECRET_KEY;
		}

		return strpos( $value, 'whsec_' ) === 0 ? OptionName::STRIPE_WEBHOOK_SECRET : null;
	}
}
