<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;

/**
 * An appointment's time: two instants in the business timezone.
 *
 * @since 1.0.0
 */
final class TimeSlot {

	/**
	 * Start of the appointment.
	 *
	 * @since 1.0.0
	 * @var DateTimeImmutable
	 */
	public DateTimeImmutable $start;

	/**
	 * End of the appointment.
	 *
	 * @since 1.0.0
	 * @var DateTimeImmutable
	 */
	public DateTimeImmutable $end;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param DateTimeImmutable $start Start of the appointment.
	 * @param DateTimeImmutable $end   End of the appointment.
	 */
	public function __construct( DateTimeImmutable $start, DateTimeImmutable $end ) {
		$this->start = $start;
		$this->end   = $end;
	}

	/**
	 * Get the booking columns that store this time: local, UTC and the timezone it was captured in.
	 *
	 * @since 1.0.0
	 *
	 * @return array{start_local: string, end_local: string, start_utc: string, end_utc: string, business_tz: string}
	 */
	public function columns(): array {
		$utc = new DateTimeZone( 'UTC' );

		return [
			'start_local' => $this->start->format( 'Y-m-d H:i:s' ),
			'end_local'   => $this->end->format( 'Y-m-d H:i:s' ),
			'start_utc'   => $this->start->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'end_utc'     => $this->end->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'business_tz' => $this->start->getTimezone()->getName(),
		];
	}
}
