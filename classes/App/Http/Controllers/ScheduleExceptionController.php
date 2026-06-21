<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Techimium\SoloBooking\App\Http\Requests\ScheduleExceptionRequest;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\App\Services\SlotService;
use Techimium\SoloBooking\App\Services\TimezoneService;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;

class ScheduleExceptionController {

	private TimezoneService $tz;
	private SlotService $slotService;

	public function __construct( TimezoneService $tz, SlotService $slotService ) {
		$this->tz          = $tz;
		$this->slotService = $slotService;
	}

	public function index( Request $request ): Response {
		$rows = ScheduleException::query()->order_by( 'start_utc', 'ASC' )->get();

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => array_map( array( $this, 'present' ), $rows ),
			),
			Response::OK
		);
	}

	/**
	 * Project a stored (UTC) exception into business-local fields for display.
	 */
	private function present( object $row ): array {
		$tz    = $this->tz->getBusinessTimezone();
		$start = ( new DateTimeImmutable( $row->start_utc, new DateTimeZone( 'UTC' ) ) )->setTimezone( $tz );
		$end   = ( new DateTimeImmutable( $row->end_utc, new DateTimeZone( 'UTC' ) ) )->setTimezone( $tz );

		return array(
			'id'      => (int) $row->id,
			'type'    => $row->type,
			'title'   => $row->title,
			'date'    => $start->format( 'Y-m-d' ),
			'start'   => $start->format( 'H:i' ),
			'end'     => $end->format( 'H:i' ),
			'all_day' => $start->format( 'H:i' ) === '00:00' && $end->format( 'H:i' ) === '00:00',
		);
	}

	public function store( Request $request ): Response {
		$data = ( new ScheduleExceptionRequest() )->validate( $request->get_body() );

		[$startUtc, $endUtc] = $this->resolveInterval( $data );

		$id = ScheduleException::query()->create(
			array(
				'type'      => $data['type'],
				'start_utc' => $startUtc,
				'end_utc'   => $endUtc,
				'source'    => 'manual',
				'title'     => $data['title'] ?? null,
			)
		);

		$this->slotService->flushCache();

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Schedule exception saved', 'solo-booking' ),
				'data'    => array( 'id' => $id ),
			),
			Response::CREATED
		);
	}

	public function destroy( Request $request ): Response {
		ScheduleException::query()->where( 'id', (int) $request->id )->delete();
		$this->slotService->flushCache();

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Schedule exception removed', 'solo-booking' ),
				'data'    => array(),
			),
			Response::OK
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
				throw new ValidationException( __( 'Invalid time range.', 'solo-booking' ) );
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
