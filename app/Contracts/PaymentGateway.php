<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Contracts;

defined( 'ABSPATH' ) || exit;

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
	 * @param int    $amount  Amount in minor units.
	 * @param string $orderId Our own reference, stored with the payment.
	 * @return array{id: string, client_secret: string}
	 */
	public function create( int $amount, string $orderId );
}
