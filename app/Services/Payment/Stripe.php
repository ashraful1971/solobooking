<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Contracts\PaymentGateway;
use Techimium\SoloBooking\App\DTOs\CardPayment;

/**
 * Takes card payments through Stripe.
 *
 * @since 1.0.0
 */
class Stripe implements PaymentGateway {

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
	 * Create a payment intent; repeating it for the same order returns the same one.
	 *
	 * @since 1.0.0
	 *
	 * @param int    $amount      Amount in minor units.
	 * @param string $orderId     Our own reference, stored with the payment.
	 * @param string $description What is paid for, shown in the Stripe dashboard and on the receipt.
	 * @param string $email       Where Stripe sends the receipt.
	 * @return CardPayment
	 */
	public function create( int $amount, string $orderId, string $description, string $email ): CardPayment {
		$site   = substr( hash( 'sha256', home_url() ), 0, 12 );
		$params = [
			'amount'               => $amount,
			'currency'             => $this->settings->currency(),
			'payment_method_types' => [ 'card' ],
			'description'          => $description,
			'receipt_email'        => $email,
			'metadata'             => [
				'sb_booking_id' => $orderId,
				'sb_site'       => $site,
			],
		];

		// Stripe refuses a key reused with other values, as a reinstalled site counting from 1 again would.
		$key = 'sb_pi_' . $site . '_' . $orderId . '_' . substr( hash( 'sha256', (string) wp_json_encode( $params ) ), 0, 12 );

		return CardPayment::fromStripe( $this->client->post( 'payment_intents', $params, $key ) );
	}

	/**
	 * Read a payment intent.
	 *
	 * @since 1.0.0
	 *
	 * @param string $id Payment intent id.
	 * @return CardPayment
	 */
	public function find( string $id ): CardPayment {
		return CardPayment::fromStripe( $this->client->get( 'payment_intents/' . rawurlencode( $id ) ) );
	}

	/**
	 * Cancel a payment intent.
	 *
	 * @since 1.0.0
	 *
	 * @param string $id Payment intent id.
	 * @return void
	 */
	public function cancel( string $id ): void {
		$this->client->post( 'payment_intents/' . rawurlencode( $id ) . '/cancel' );
	}
}
