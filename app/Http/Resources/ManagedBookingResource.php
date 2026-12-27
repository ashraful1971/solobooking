<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\DTOs\ManagedBooking;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\Core\Http\JsonResource;

/**
 * A booking as its customer sees it.
 *
 * @since 1.0.0
 */
class ManagedBookingResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function toArray(): array {
		/** @var ManagedBooking $managed */
		$managed = $this->resource;
		$booking = $managed->booking;

		return [
			'id'                  => $booking->id,
			'service_name'        => $booking->service_name,
			'start_local'         => $booking->start_local,
			'end_local'           => $booking->end_local,
			'business_tz'         => $booking->business_tz,
			'customer_tz'         => $booking->customer_tz,
			'status'              => $booking->status,
			'can_cancel'          => $managed->canCancel,
			'cancel_cutoff_hours' => $managed->cancelCutoffHours,
			'business_name'       => BusinessProfile::name(),
			'business_email'      => BusinessProfile::email(),
			'amount'              => $booking->amount,
			'paid_amount'         => $booking->paid_amount,
			'balance_due'         => $booking->balanceDue(),
			'currency'            => $booking->currency,
			'payment_method'      => $booking->payment ? $booking->payment->method : null,
		];
	}
}
