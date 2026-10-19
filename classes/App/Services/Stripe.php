<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use Stripe\StripeClient;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\Contracts\PaymentGateway;

class Stripe implements PaymentGateway {

	private StripeClient $client;

	public function __construct() {
		$this->client = new StripeClient( Option::get( 'stripe_secret_key' ) );
	}

	public function create( int $amount, string $orderId ): string {
		$response = $this->client->paymentIntents->create(
			array(
				'amount'               => $amount,
				'currency'             => strtolower( Option::get( 'currency' ) ?: 'USD' ),
				'payment_method_types' => array( 'card' ),
				'metadata'             => array( 'order_id' => $orderId ),
			),
			array( 'idempotency_key' => 'sb_pi_' . $orderId )
		);

		return $response['client_secret'];
	}
}
