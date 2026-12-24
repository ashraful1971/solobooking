<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Exceptions\PaymentGatewayException;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Support\StripeKeys;
use Techimium\SoloBooking\Core\Support\Log;

/**
 * The owner's Stripe connection. Secrets never leave the server: the status carries flags only,
 * and a failed check reports a fixed sentence, never Stripe's own message (it can quote the key).
 *
 * @since 1.0.0
 */
class StripeConnection {

	/**
	 * Events the webhook must receive.
	 *
	 * @since 1.0.0
	 */
	public const WEBHOOK_EVENTS = [ 'payment_intent.succeeded', 'charge.refunded', 'charge.dispute.created', 'charge.dispute.closed' ];

	/**
	 * Calls the API.
	 *
	 * @since 1.0.0
	 * @var StripeClient
	 */
	private StripeClient $client;

	/**
	 * Reads the payment settings.
	 *
	 * @since 1.0.0
	 * @var PaymentSettings
	 */
	private PaymentSettings $settings;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param StripeClient    $client   Calls the API.
	 * @param PaymentSettings $settings Reads the settings.
	 */
	public function __construct( StripeClient $client, PaymentSettings $settings ) {
		$this->client   = $client;
		$this->settings = $settings;
	}

	/**
	 * Get what the Settings screen shows about the connection.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function status(): array {
		$publishable = (string) Option::get( OptionName::STRIPE_PUBLISHABLE_KEY );
		$secret      = (string) Option::get( OptionName::STRIPE_SECRET_KEY );
		$webhookUrl  = $this->webhookUrl();

		return [
			'publishable_key_set' => $publishable !== '',
			'secret_key_set'      => $secret !== '',
			'webhook_secret_set'  => (string) Option::get( OptionName::STRIPE_WEBHOOK_SECRET ) !== '',
			'mode'                => StripeKeys::mode( $secret ) ?? StripeKeys::mode( $publishable ),
			'mode_mismatch'       => StripeKeys::modesDiffer( $publishable, $secret ),
			'ready'               => $this->settings->acceptsCard(),
			'webhook_url'         => $webhookUrl,
			'webhook_events'      => self::WEBHOOK_EVENTS,
			'webhook_url_secure'  => wp_parse_url( $webhookUrl, PHP_URL_SCHEME ) === 'https',
		];
	}

	/**
	 * Proves the saved secret key authenticates, and that Stripe sends this site the events it needs.
	 * An unsuccessful check is a result, not an error.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function check(): array {
		if ( (string) Option::get( OptionName::STRIPE_SECRET_KEY ) === '' ) {
			return $this->failed( 'missing_keys' );
		}

		try {
			$balance = $this->client->get( 'balance' );
		} catch ( PaymentGatewayException $exception ) {
			$errors = [
				0   => 'network',
				401 => 'invalid_key',
				403 => 'permission',
			];

			return $this->failed( $errors[ $exception->status() ] ?? 'unexpected', $exception );
		}

		$mode = ! empty( $balance['livemode'] ) ? 'live' : 'test';

		return [
			'ok'      => true,
			'mode'    => $mode,
			'error'   => null,
			'message' => $mode === 'live'
				? __( 'Connected to Stripe in live mode. Your secret key works.', 'solo-booking' )
				: __( 'Connected to Stripe in test mode. Your secret key works.', 'solo-booking' ),
			'warning' => $this->webhookWarning(),
		];
	}

	/**
	 * Get what is wrong with this site's webhook endpoint in Stripe.
	 *
	 * @since 1.0.0
	 *
	 * @return string|null Null when it is fine, or when the key may not read endpoints.
	 */
	private function webhookWarning(): ?string {
		try {
			$endpoints = (array) ( $this->client->get( 'webhook_endpoints', [ 'limit' => 100 ] )['data'] ?? [] );
		} catch ( PaymentGatewayException $exception ) {
			return null;
		}

		$own = array_filter( $endpoints, fn ( array $endpoint ) => untrailingslashit( (string) ( $endpoint['url'] ?? '' ) ) === untrailingslashit( $this->webhookUrl() ) );
		if ( ! $own ) {
			return __( 'Stripe has no webhook endpoint with this site’s webhook address in this mode. Add it in Stripe, or refunds and disputes will not show up here.', 'solo-booking' );
		}

		$enabled = array_filter( $own, static fn ( array $endpoint ) => ( $endpoint['status'] ?? '' ) === 'enabled' );
		if ( ! $enabled ) {
			return __( 'This site’s webhook endpoint is disabled in Stripe. Enable it there.', 'solo-booking' );
		}

		$events  = array_merge( ...array_values( array_map( static fn ( array $endpoint ) => (array) ( $endpoint['enabled_events'] ?? [] ), $enabled ) ) );
		$missing = in_array( '*', $events, true ) ? [] : array_diff( self::WEBHOOK_EVENTS, $events );

		return $missing
			/* translators: %s: Stripe event names, separated by commas */
			? sprintf( __( 'This site’s webhook endpoint in Stripe does not send these events: %s. Add them there.', 'solo-booking' ), implode( ', ', $missing ) )
			: null;
	}

	/**
	 * Get the address Stripe sends events to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	private function webhookUrl(): string {
		return rest_url( 'solo-booking/v1/stripe/webhook' );
	}

	/**
	 * Forget the keys.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function disconnect(): void {
		Option::query()->whereIn( 'name', StripeKeys::FIELDS )->delete();
	}

	/**
	 * Build the result of an unsuccessful check.
	 *
	 * @since 1.0.0
	 *
	 * @param string                       $error     What went wrong.
	 * @param PaymentGatewayException|null $exception The exception, when there is one.
	 * @return array
	 */
	private function failed( string $error, ?PaymentGatewayException $exception = null ): array {
		if ( $exception !== null ) {
			Log::error( 'Stripe connection check failed: ' . $exception->getMessage() );
		}

		return [
			'ok'      => false,
			'mode'    => null,
			'error'   => $error,
			'message' => $this->message( $error ),
			'warning' => null,
		];
	}

	/**
	 * Get the translated text for a failed check.
	 *
	 * @since 1.0.0
	 *
	 * @param string $error What went wrong.
	 * @return string
	 */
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
