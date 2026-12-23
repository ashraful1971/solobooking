<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use Stripe\Exception\ApiConnectionException;
use Stripe\Exception\ApiErrorException;
use Stripe\Exception\AuthenticationException;
use Stripe\Exception\PermissionException;
use Stripe\HttpClient\CurlClient;
use Stripe\StripeClient;
use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Support\StripeKeys;
use Techimium\SoloBooking\Core\Support\Log;
use Throwable;

/**
 * The owner's Stripe connection. Secrets never leave the server: the status carries flags only,
 * and a failed check reports a fixed sentence, never Stripe's own message (it can quote the key).
 */
class StripeConnection {

	public const WEBHOOK_EVENTS = [ 'payment_intent.succeeded', 'charge.refunded' ];

	private PaymentSettings $settings;

	public function __construct( PaymentSettings $settings ) {
		$this->settings = $settings;
	}

	public function status(): array {
		$publishable = (string) Option::get( OptionName::STRIPE_PUBLISHABLE_KEY );
		$secret      = (string) Option::get( OptionName::STRIPE_SECRET_KEY );
		$webhookUrl  = rest_url( 'solo-booking/v1/stripe/webhook' );

		return [
			'publishable_key_set' => '' !== $publishable,
			'secret_key_set'      => '' !== $secret,
			'webhook_secret_set'  => '' !== (string) Option::get( OptionName::STRIPE_WEBHOOK_SECRET ),
			'mode'                => StripeKeys::mode( $secret ) ?? StripeKeys::mode( $publishable ),
			'mode_mismatch'       => StripeKeys::modesDiffer( $publishable, $secret ),
			'ready'               => $this->settings->acceptsCard(),
			'webhook_url'         => $webhookUrl,
			'webhook_events'      => self::WEBHOOK_EVENTS,
			'webhook_url_secure'  => 'https' === wp_parse_url( $webhookUrl, PHP_URL_SCHEME ),
		];
	}

	/** Proves the saved secret key authenticates. An unsuccessful check is a result, not an error. */
	public function check(): array {
		$secret = (string) Option::get( OptionName::STRIPE_SECRET_KEY );
		if ( '' === $secret ) {
			return $this->failed( 'missing_keys' );
		}

		CurlClient::instance()->setTimeout( 10 )->setConnectTimeout( 5 );

		try {
			$balance = ( new StripeClient( [ 'api_key' => $secret ] ) )->balance->retrieve();
		} catch ( AuthenticationException $e ) {
			return $this->failed( 'invalid_key', $e );
		} catch ( PermissionException $e ) {
			return $this->failed( 'permission', $e );
		} catch ( ApiConnectionException $e ) {
			return $this->failed( 'network', $e );
		} catch ( Throwable $e ) {
			return $this->failed( 'unexpected', $e );
		}

		$mode = $balance->livemode ? 'live' : 'test';

		return [
			'ok'      => true,
			'mode'    => $mode,
			'error'   => null,
			'message' => 'live' === $mode
				? __( 'Connected to Stripe in live mode. Your secret key works.', 'solo-booking' )
				: __( 'Connected to Stripe in test mode. Your secret key works.', 'solo-booking' ),
		];
	}

	public function disconnect(): void {
		Option::query()->whereIn( 'name', StripeKeys::FIELDS )->delete();
	}

	private function failed( string $error, ?Throwable $e = null ): array {
		if ( null !== $e ) {
			Log::error(
				sprintf(
					'Stripe connection check failed: %s (HTTP %s)',
					get_class( $e ),
					$e instanceof ApiErrorException ? (string) $e->getHttpStatus() : '-'
				)
			);
		}

		return [
			'ok'      => false,
			'mode'    => null,
			'error'   => $error,
			'message' => $this->message( $error ),
		];
	}

	private function message( string $error ): string {
		switch ( $error ) {
			case 'missing_keys':
				return __( 'Save your secret key first.', 'solo-booking' );
			case 'invalid_key':
				return __( 'Stripe rejected the saved secret key. Check it in your Stripe dashboard and save it again.', 'solo-booking' );
			case 'permission':
				return __( 'Stripe accepted the key but it can’t read your account. Card payments may still work if the key can create payments.', 'solo-booking' );
			case 'network':
				return __( 'Couldn’t reach Stripe. Try again in a moment.', 'solo-booking' );
			default:
				return __( 'Something went wrong while checking Stripe.', 'solo-booking' );
		}
	}
}
