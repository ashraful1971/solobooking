<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\Core\Http\JsonResource;

/**
 * The payment of a booking.
 *
 * @since 1.0.0
 */
class BookingPaymentResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,mixed>
	 */
	public function toArray(): array {
		/** @var Payment $payment */
		$payment = $this->resource;

		return [
			'id'              => $payment->id,
			'amount'          => $payment->amount,
			'method'          => $payment->method,
			'transaction_id'  => $payment->transaction_id,
			'status'          => $payment->status,
			'data'            => $payment->data,
			'paid_at'         => $payment->paid_at,
			'refunded_amount' => $payment->refunded_amount,
			'created_at'      => $payment->created_at,
			'updated_at'      => $payment->updated_at,
		];
	}
}
