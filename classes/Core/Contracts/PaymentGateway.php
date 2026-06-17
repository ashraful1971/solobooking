<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Contracts;

interface PaymentGateway {

	public function create( int $amount, string $orderId );
}
