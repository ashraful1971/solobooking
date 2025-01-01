<?php

namespace Techimium\SoloBooking\Contracts;

interface PaymentGateway
{
    public function create(float $amount, string $orderId);
}