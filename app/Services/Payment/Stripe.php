<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use Stripe\StripeClient;
use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Contracts\PaymentGateway;
use Techimium\SoloBooking\App\Models\Option;

class Stripe implements PaymentGateway {

	private PaymentSettings $settings;

	public function __construct( PaymentSettings $settings ) {
		$this->settings = $settings;
	}

	/** @return array{id: string, client_secret: string} */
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
