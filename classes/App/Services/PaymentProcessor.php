<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

use Techimium\SoloBooking\Core\Contracts\PaymentGateway;

class PaymentProcessor {

	private PaymentGateway $paymentGateway;

	public function __construct( string $paymentMethod = 'stripe' ) {
		switch ( $paymentMethod ) {
			case 'stripe':
				$this->paymentGateway = new Stripe();
				break;
			default:
				throw new \Exception( 'Payment method not supported' );
		}
	}

	public function create( int $amount, string $orderId ) {
		return $this->paymentGateway->create( $amount, $orderId );
	}
}
