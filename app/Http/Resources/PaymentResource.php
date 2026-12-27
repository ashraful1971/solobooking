<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\Core\Http\JsonResource;
use function Techimium\SoloBooking\app;

/**
 * A payment as the Payments screen shows it; never the gateway payload in `data`.
 *
 * @since 1.0.0
 */
class PaymentResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function toArray(): array {
		/** @var Payment $payment */
		$payment = $this->resource;
		$booking = $payment->booking;

		return [
			'id'              => $payment->id,
			'amount'          => $payment->amount,
			'refunded_amount' => $payment->refunded_amount,
			'received_amount' => $payment->netAmount(),
			'currency'        => $payment->currency,
			'method'          => $payment->method,
			'status'          => $payment->status,
			'state'           => $payment->displayState(),
			'transaction_id'  => $payment->transaction_id,
			'reference'       => $payment->reference(),
			'paid_at'         => $payment->paid_at,
			'created_at'      => $payment->created_at,
			'occurred_at'     => $payment->occurredAt(),
			'occurred_local'  => app( TimezoneService::class )->utcToLocal( $payment->occurredAt() ),
			'purpose'         => $payment->purpose,
			'can_mark_paid'   => $payment->canBeMarkedPaid(),
			'booking'         => [
				'id'              => $booking->id,
				'name'            => $booking->name,
				'email'           => $booking->email,
				'phone'           => $booking->phone,
				'status'          => $booking->status,
				'amount'          => $booking->amount,
				'paid_amount'     => $booking->paid_amount,
				'start_local'     => $booking->start_local,
				'end_local'       => $booking->end_local,
				'booking_type_id' => $booking->booking_type_id,
				'service'         => $booking->service_name,
				'balance_due'     => $booking->balanceDue(),
			],
		];
	}
}
