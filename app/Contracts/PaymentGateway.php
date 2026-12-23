<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Contracts;

defined( 'ABSPATH' ) || exit;

interface PaymentGateway {

	public function create( int $amount, string $orderId );
}
