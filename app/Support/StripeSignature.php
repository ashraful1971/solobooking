<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

/**
 * Checks that a webhook request really comes from Stripe.
 *
 * @since 1.0.0
 */
final class StripeSignature {

	/**
	 * Seconds a signature stays valid, so a recorded request cannot be replayed later.
	 *
	 * @since 1.0.0
	 */
	public const TOLERANCE = 300;

	/**
	 * Whether the header signs this payload with this secret. While a secret is being rolled the
	 * header holds several signatures; one match is enough.
	 *
	 * @since 1.0.0
	 *
	 * @param string $payload Raw request body.
	 * @param string $header  Value of the Stripe-Signature header, e.g. `t=1700000000,v1=abc`.
	 * @param string $secret  Webhook signing secret.
	 * @param int    $now     Current Unix time.
	 * @return bool
	 */
	public static function isValid( string $payload, string $header, string $secret, int $now ): bool {
		if ( $secret === '' || ! preg_match( '/(?:^|,)\s*t=(\d+)/', $header, $time ) || abs( $now - (int) $time[1] ) > self::TOLERANCE ) {
			return false;
		}

		$expected = hash_hmac( 'sha256', $time[1] . '.' . $payload, $secret );
		preg_match_all( '/(?:^|,)\s*v1=([0-9a-f]+)/', $header, $signatures );

		foreach ( $signatures[1] as $signature ) {
			if ( hash_equals( $expected, $signature ) ) {
				return true;
			}
		}

		return false;
	}
}
