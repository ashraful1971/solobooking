<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\PaymentGateway;
use Techimium\SoloBooking\Enums\PaymentMethod;

class PaymentProcessor {

	private PaymentGateway $paymentGateway;

	public function __construct( string $paymentMethod = PaymentMethod::STRIPE ) {
		switch ( $paymentMethod ) {
			case PaymentMethod::STRIPE:
				$this->paymentGateway = new Stripe();
				break;
			default:
				throw new \Exception( __( 'Payment method not supported', 'solo-booking' ) );
		}
	}

	public function create( int $amount, string $orderId ) {
		return $this->paymentGateway->create( $amount, $orderId );
	}
}
