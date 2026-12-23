<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Contracts;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\DTOs\CardPayment;
use Techimium\SoloBooking\App\Exceptions\PaymentGatewayException;

/**
 * A service that takes online payments.
 *
 * @since 1.0.0
 */
interface PaymentGateway {

	/**
	 * Start a payment the browser can finish.
	 *
	 * @since 1.0.0
	 *
	 * @param int    $amount      Amount in minor units.
	 * @param string $currency    ISO currency code.
	 * @param string $orderId     Our own reference, stored with the payment.
	 * @param string $description What is paid for, as the owner and the client see it.
	 * @param string $email       Where the gateway sends the receipt.
	 * @return CardPayment
	 * @throws PaymentGatewayException When the gateway refuses or cannot be reached.
	 */
	public function create( int $amount, string $currency, string $orderId, string $description, string $email ): CardPayment;

	/**
	 * Read a payment's current state.
	 *
	 * @since 1.0.0
	 *
	 * @param string $id The gateway's id.
	 * @return CardPayment
	 * @throws PaymentGatewayException When the gateway refuses or cannot be reached.
	 */
	public function find( string $id ): CardPayment;

	/**
	 * Cancel an unfinished payment, so it can no longer be paid.
	 *
	 * @since 1.0.0
	 *
	 * @param string $id The gateway's id.
	 * @return void
	 * @throws PaymentGatewayException When the gateway refuses, as it does once the money was taken, or cannot be reached.
	 */
	public function cancel( string $id ): void;
}
