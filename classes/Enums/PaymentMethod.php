<?php

namespace Techimium\SoloBooking\Enums;

enum PaymentMethod: string
{
    case STRIPE = 'stripe';
    case CASH = 'cash';
}
