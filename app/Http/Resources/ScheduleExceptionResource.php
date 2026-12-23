<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\Core\Http\JsonResource;
use function Techimium\SoloBooking\app;

/**
 * Time off or extra hours, in business-local time.
 *
 * @since 1.0.0
 */
class ScheduleExceptionResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function toArray(): array {
		/** @var ScheduleException $exception */
		$exception = $this->resource;

		$utc   = new DateTimeZone( 'UTC' );
		$tz    = app( TimezoneService::class )->getBusinessTimezone();
		$start = ( new DateTimeImmutable( $exception->start_utc, $utc ) )->setTimezone( $tz );
		$end   = ( new DateTimeImmutable( $exception->end_utc, $utc ) )->setTimezone( $tz );

		return [
			'id'      => $exception->id,
			'type'    => $exception->type,
			'title'   => $exception->title,
			'date'    => $start->format( 'Y-m-d' ),
			'start'   => $start->format( 'H:i' ),
			'end'     => $end->format( 'H:i' ),
			'all_day' => $start->format( 'H:i' ) === '00:00' && $end->format( 'H:i' ) === '00:00',
		];
	}
}
