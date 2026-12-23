<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use Stripe\StripeClient;
use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Contracts\PaymentGateway;
use Techimium\SoloBooking\App\Models\Option;

/**
 * Takes card payments through Stripe.
 *
 * @since 1.0.0
 */
class Stripe implements PaymentGateway {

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
	 * @param PaymentSettings $settings Reads the settings.
	 */
	public function __construct( PaymentSettings $settings ) {
		$this->settings = $settings;
	}

	/**
	 * Create a payment intent; repeating it for the same order returns the same one.
	 *
	 * @since 1.0.0
	 *
	 * @param int    $amount  Amount in minor units.
	 * @param string $orderId Our own reference, stored with the payment.
	 * @return array{id: string, client_secret: string}
	 */
	public function create( int $amount, string $orderId ): array {
		$site   = substr( hash( 'sha256', home_url() ), 0, 12 );
		$client = new StripeClient( Option::get( OptionName::STRIPE_SECRET_KEY ) );

		$response = $client->paymentIntents->create(
			[
				'amount'               => $amount,
				'currency'             => $this->settings->currency(),
				'payment_method_types' => [ 'card' ],
				'metadata'             => [
					'sb_booking_id' => $orderId,
					'sb_site'       => $site,
				],
			],
			[ 'idempotency_key' => 'sb_pi_' . $site . '_' . $orderId ]
		);

		return [
			'id'            => $response['id'],
			'client_secret' => $response['client_secret'],
		];
	}
}
