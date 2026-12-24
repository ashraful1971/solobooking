<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\Core\Http\JsonResource;
use function Techimium\SoloBooking\app;

/**
 * A booking on the dashboard, with how long it blocks the calendar.
 *
 * @since 1.0.0
 */
class DashboardBookingResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function toArray(): array {
		/** @var Booking $booking */
		$booking = $this->resource;
		$type    = $booking->bookingType;
		$payment = $booking->payment;
		$slots   = app( SlotService::class );

		return [
			'id'              => $booking->id,
			'booking_type_id' => $booking->booking_type_id,
			'name'            => $booking->name,
			'email'           => $booking->email,
			'phone'           => $booking->phone,
			'description'     => $booking->description,
			'status'          => $booking->status,
			'amount'          => $booking->amount,
			'paid_amount'     => $booking->paid_amount,
			'currency'        => $booking->currency,
			'start_local'     => $booking->start_local,
			'end_local'       => $booking->end_local,
			'start_utc'       => $booking->start_utc,
			'end_utc'         => $booking->end_utc,
			'service'         => $booking->service_name,
			'duration'        => $type ? $type->duration : null,
			'buffer_minutes'  => $type ? $slots->bufferMinutes( $type ) : $slots->defaultBufferMinutes(),
			'payment'         => $payment ? [
				'id'     => $payment->id,
				'method' => $payment->method,
				'status' => $payment->status,
				'amount' => $payment->amount,
			] : null,
		];
	}
}
