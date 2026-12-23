<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\Core\Http\JsonResource;
use function Techimium\SoloBooking\app;

/**
 * A booking on the week panel.
 *
 * @since 1.0.0
 */
class ScheduleBookingResource extends JsonResource {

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

		$utc   = new DateTimeZone( 'UTC' );
		$type  = $booking->bookingType;
		$slots = app( SlotService::class );

		return [
			'id'               => $booking->id,
			'name'             => $booking->name,
			'status'           => $booking->status,
			'service'          => $type ? $type->name : null,
			'start_local'      => $booking->start_local,
			'end_local'        => $booking->end_local,
			'duration_minutes' => intdiv(
				( new DateTimeImmutable( $booking->end_utc, $utc ) )->getTimestamp() - ( new DateTimeImmutable( $booking->start_utc, $utc ) )->getTimestamp(),
				60
			),
			'buffer_minutes'   => $type ? $slots->bufferMinutes( $type ) : $slots->defaultBufferMinutes(),
		];
	}
}
