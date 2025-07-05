<?php

namespace Techimium\SoloBooking\Core\Contracts;

interface PaymentGateway
{
    public function create(float $amount, string $orderId);
}