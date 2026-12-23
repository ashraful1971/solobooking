<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Schedule;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\DTOs\ScheduleExceptionData;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;

/**
 * The owner's one-off time off / extra opening hours, entered as a business-local
 * date (+ optional times) and stored as a UTC interval.
 */
class ScheduleExceptionService {

	private TimezoneService $tz;
	private SlotService $slotService;

	public function __construct( TimezoneService $tz, SlotService $slotService ) {
		$this->tz          = $tz;
		$this->slotService = $slotService;
	}

	/**
	 * List every exception, soonest first.
	 *
	 * @return ScheduleException[]
	 */
	public function all(): array {
		return ScheduleException::query()->orderBy( 'start_utc', 'ASC' )->get();
	}

	/**
	 * @throws ValidationException
	 */
	public function create( ScheduleExceptionData $data ): ScheduleException {
		[$startUtc, $endUtc] = $this->resolveInterval( $data );

		$exception = ScheduleException::create(
			[
				'type'      => $data->type,
				'start_utc' => $startUtc,
				'end_utc'   => $endUtc,
				'source'    => 'manual',
				'title'     => $data->title,
			]
		);

		$this->slotService->flushCache();

		return $exception;
	}

	public function delete( int $id ): void {
		ScheduleException::findOrFail( $id )->delete();
		$this->slotService->flushCache();
	}

	/**
	 * Resolve a business-local date (+ optional times) to a UTC [start, end] pair.
	 * With no times the whole local day is used.
	 *
	 * @return array{0: string, 1: string}
	 * @throws ValidationException
	 */
	private function resolveInterval( ScheduleExceptionData $data ): array {
		$date      = $data->date;
		$startTime = $data->startTime;
		$endTime   = $data->endTime;
		$utc       = new DateTimeZone( 'UTC' );

		if ( $startTime && $endTime ) {
			$start = $this->tz->toUtc( $date, $startTime );
			$end   = $this->tz->toUtc( $date, $endTime );

			if ( $start === null || $end === null || $end <= $start ) {
				throw new ValidationException( esc_html__( 'Invalid time range.', 'solo-booking' ) );
			}

			return [ $start->format( 'Y-m-d H:i:s' ), $end->format( 'Y-m-d H:i:s' ) ];
		}

		$startLocal = new DateTimeImmutable( $date . ' 00:00:00', $this->tz->getBusinessTimezone() );

		return [
			$startLocal->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			$startLocal->modify( '+1 day' )->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
		];
	}
}
