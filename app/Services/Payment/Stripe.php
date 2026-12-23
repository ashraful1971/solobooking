<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use Stripe\StripeClient;
use Techimium\SoloBooking\App\Contracts\PaymentGateway;
use Techimium\SoloBooking\App\Models\Option;

class Stripe implements PaymentGateway {

	private StripeClient $client;

	public function __construct() {
		$this->client = new StripeClient( Option::get( 'stripe_secret_key' ) );
	}

	/** @return array{id: string, client_secret: string} */
	public function create( int $amount, string $orderId ): array {
		$site = substr( hash( 'sha256', home_url() ), 0, 12 );

		$response = $this->client->paymentIntents->create(
			array(
				'amount'               => $amount,
				'currency'             => ( new PaymentSettings() )->currency(),
				'payment_method_types' => array( 'card' ),
				'metadata'             => array(
					'sb_booking_id' => $orderId,
					'sb_site'       => $site,
				),
			),
			array( 'idempotency_key' => 'sb_pi_' . $site . '_' . $orderId )
		);

		return array(
			'id'            => $response['id'],
			'client_secret' => $response['client_secret'],
		);
	}
}
