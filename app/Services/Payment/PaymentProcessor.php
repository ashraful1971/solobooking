<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Contracts\PaymentGateway;

class PaymentProcessor {

	private PaymentGateway $paymentGateway;

	public function __construct( string $paymentMethod = PaymentMethod::STRIPE ) {
		switch ( $paymentMethod ) {
			case PaymentMethod::STRIPE:
				$this->paymentGateway = new Stripe();
				break;
			default:
				throw new \Exception( esc_html__( 'Payment method not supported', 'solo-booking' ) );
		}
	}

	/** @return array{id: string, client_secret: string} */
	public function create( int $amount, string $orderId ): array {
		return $this->paymentGateway->create( $amount, $orderId );
	}
}
