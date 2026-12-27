<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Schedule;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Constants\ExceptionSource;
use Techimium\SoloBooking\App\DTOs\ScheduleExceptionData;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;

/**
 * The owner's one-off time off / extra opening hours, entered as a business-local
 * date (+ optional times) and stored as a UTC interval.
 *
 * @since 1.0.0
 */
class ScheduleExceptionService {

	/**
	 * Knows the business timezone.
	 *
	 * @since 1.0.0
	 * @var TimezoneService
	 */
	private TimezoneService $tz;

	/**
	 * Computes free times.
	 *
	 * @since 1.0.0
	 * @var SlotService
	 */
	private SlotService $slotService;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param TimezoneService $tz          Knows the business timezone.
	 * @param SlotService     $slotService Computes free times.
	 */
	public function __construct( TimezoneService $tz, SlotService $slotService ) {
		$this->tz          = $tz;
		$this->slotService = $slotService;
	}

	/**
	 * List every exception, soonest first.
	 *
	 * @since 1.0.0
	 *
	 * @return ScheduleException[]
	 */
	public function all(): array {
		return ScheduleException::query()->orderBy( 'start_utc', 'ASC' )->get();
	}

	/**
	 * Add time off or extra hours.
	 *
	 * @since 1.0.0
	 *
	 * @param ScheduleExceptionData $data The exception to add.
	 * @return ScheduleException
	 * @throws ValidationException
	 */
	public function create( ScheduleExceptionData $data ): ScheduleException {
		[$startUtc, $endUtc] = $this->resolveInterval( $data );

		$exception = ScheduleException::create(
			[
				'type'      => $data->type,
				'start_utc' => $startUtc,
				'end_utc'   => $endUtc,
				'source'    => ExceptionSource::MANUAL,
				'title'     => $data->title,
			]
		);

		$this->slotService->flushCache();

		return $exception;
	}

	/**
	 * Remove an exception.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Id of the record.
	 * @return void
	 */
	public function delete( int $id ): void {
		ScheduleException::findOrFail( $id )->delete();
		$this->slotService->flushCache();
	}

	/**
	 * Resolve a business-local date (+ optional times) to a UTC [start, end] pair.
	 * With no times the whole local day is used.
	 *
	 * @since 1.0.0
	 *
	 * @param ScheduleExceptionData $data The exception to add.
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
