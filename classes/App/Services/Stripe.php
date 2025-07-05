<?php

namespace Techimium\SoloBooking\App\Services;

use Exception;
use Stripe\StripeClient;
use Techimium\SoloBooking\Core\Contracts\PaymentGateway;
use Techimium\SoloBooking\App\Models\Option;

class Stripe implements PaymentGateway{
    private $client;

    public function __construct() {
        $secret = Option::get('stripe_secret_key');

        $this->client = new StripeClient($secret);
    }
    public function create(float $amount, string $orderId) {
        try{
            $response = $this->client->paymentIntents->create([
                'amount' => round($amount * 100),
                'currency' => 'usd',
                'payment_method_types' => ['card'],
                'metadata' => ['order_id' => $orderId],
            ]);

            return $response['client_secret'];
        } catch (Exception $e) {
            return $e->getMessage();
        }
    }
}