<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Schedule;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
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

	/** @return array[] Business-local projections, soonest first. */
	public function all(): array {
		return array_map( array( $this, 'present' ), ScheduleException::query()->order_by( 'start_utc', 'ASC' )->get() );
	}

	/**
	 * @param array $data Validated: type, date, optional start_time/end_time/title.
	 * @throws ValidationException
	 */
	public function create( array $data ): ScheduleException {
		[$startUtc, $endUtc] = $this->resolveInterval( $data );

		$exception = ScheduleException::create(
			array(
				'type'      => $data['type'],
				'start_utc' => $startUtc,
				'end_utc'   => $endUtc,
				'source'    => 'manual',
				'title'     => $data['title'] ?? null,
			)
		);

		$this->slotService->flushCache();

		return $exception;
	}

	public function delete( int $id ): void {
		ScheduleException::findOrFail( $id )->delete();
		$this->slotService->flushCache();
	}

	private function present( ScheduleException $exception ): array {
		$utc   = new DateTimeZone( 'UTC' );
		$tz    = $this->tz->getBusinessTimezone();
		$start = ( new DateTimeImmutable( $exception->start_utc, $utc ) )->setTimezone( $tz );
		$end   = ( new DateTimeImmutable( $exception->end_utc, $utc ) )->setTimezone( $tz );

		return array(
			'id'      => $exception->id,
			'type'    => $exception->type,
			'title'   => $exception->title,
			'date'    => $start->format( 'Y-m-d' ),
			'start'   => $start->format( 'H:i' ),
			'end'     => $end->format( 'H:i' ),
			'all_day' => $start->format( 'H:i' ) === '00:00' && $end->format( 'H:i' ) === '00:00',
		);
	}

	/**
	 * Resolve a business-local date (+ optional times) to a UTC [start, end] pair.
	 * With no times the whole local day is used.
	 *
	 * @return array{0: string, 1: string}
	 * @throws ValidationException
	 */
	private function resolveInterval( array $data ): array {
		$date      = $data['date'];
		$startTime = $data['start_time'] ?? null;
		$endTime   = $data['end_time'] ?? null;
		$utc       = new DateTimeZone( 'UTC' );

		if ( $startTime && $endTime ) {
			$start = $this->tz->toUtc( $date, $startTime );
			$end   = $this->tz->toUtc( $date, $endTime );

			if ( $start === null || $end === null || $end <= $start ) {
				throw new ValidationException( esc_html__( 'Invalid time range.', 'solo-booking' ) );
			}

			return array( $start->format( 'Y-m-d H:i:s' ), $end->format( 'Y-m-d H:i:s' ) );
		}

		$startLocal = new DateTimeImmutable( $date . ' 00:00:00', $this->tz->getBusinessTimezone() );

		return array(
			$startLocal->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			$startLocal->modify( '+1 day' )->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
		);
	}
}
