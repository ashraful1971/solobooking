<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\Core\Http\JsonResource;

/**
 * A booking as the owner sees it, with its service and payment.
 *
 * @since 1.0.0
 */
class BookingResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,mixed>
	 */
	public function toArray(): array {
		/** @var Booking $booking */
		$booking = $this->resource;

		return [
			'id'               => $booking->id,
			'booking_type_id'  => $booking->booking_type_id,
			'service_name'     => $booking->service_name,
			'name'             => $booking->name,
			'phone'            => $booking->phone,
			'email'            => $booking->email,
			'description'      => $booking->description,
			'answers'          => $booking->answers ?? [],
			'amount'           => $booking->amount,
			'paid_amount'      => $booking->paid_amount,
			'balance_due'      => $booking->balanceDue(),
			'currency'         => $booking->currency,
			'start_local'      => $booking->start_local,
			'end_local'        => $booking->end_local,
			'start_utc'        => $booking->start_utc,
			'end_utc'          => $booking->end_utc,
			'business_tz'      => $booking->business_tz,
			'customer_tz'      => $booking->customer_tz,
			'status'           => $booking->status,
			'source'           => $booking->source,
			'cancelled_at'     => $booking->cancelled_at,
			'cancelled_by'     => $booking->cancelled_by,
			'can_delete'       => $booking->canBeDeleted(),
			'reminder_sent_at' => $booking->reminder_sent_at,
			'created_at'       => $booking->created_at,
			'updated_at'       => $booking->updated_at,
			'payment'          => $booking->payment ? BookingPaymentResource::make( $booking->payment )->toArray() : null,
			'booking_type'     => $booking->bookingType ? BookingTypeResource::make( $booking->bookingType )->toArray() : null,
		];
	}
}
