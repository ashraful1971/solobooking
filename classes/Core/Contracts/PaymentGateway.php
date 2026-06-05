<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Contracts;

interface PaymentGateway {

	public function create( float $amount, string $orderId );
}
