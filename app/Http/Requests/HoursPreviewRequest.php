<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use Techimium\SoloBooking\App\Constants\ExceptionType;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Support\WallClock;

/**
 * Unsaved hours from the Settings draft: weekly ranges, staged date entries, saved
 * entries being removed and the local dates to show.
 */
class HoursPreviewRequest {

	public const MAX_DATES = 31;

	private const DAYS = array( 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday' );

	/**
	 * @return array{weekly: array, staged: array, skip: int[], dates: string[]}
	 * @throws ValidationException
	 */
	public function validate( array $data ): array {
		$weekly = array();
		foreach ( self::DAYS as $day ) {
			// Overlaps are merged by the projection: a draft with an error can still be previewed.
			foreach ( (array) ( $data['availability'][ $day ] ?? array() ) as $range ) {
				$weekly[ $day ][] = $this->range( $range );
			}
		}

		$staged = array();
		foreach ( (array) ( $data['creates'] ?? array() ) as $entry ) {
			if ( ! is_array( $entry ) || ! ExceptionType::isValid( (string) ( $entry['type'] ?? '' ) ) ) {
				$this->fail();
			}
			[ $start, $end ] = $this->range( $entry );
			$staged[]        = array(
				'type'  => (string) $entry['type'],
				'date'  => $this->date( $entry['date'] ?? null ),
				'start' => $start,
				'end'   => $end,
			);
		}

		$dates = array_values( array_unique( array_map( array( $this, 'date' ), (array) ( $data['dates'] ?? array() ) ) ) );
		sort( $dates );
		if ( ! $dates || count( $dates ) > self::MAX_DATES || $this->spanDays( $dates ) > Period::MAX_DAYS ) {
			$this->fail();
		}

		return array(
			'weekly' => $weekly,
			'staged' => $staged,
			'skip'   => array_map( 'intval', (array) ( $data['deletes'] ?? array() ) ),
			'dates'  => $dates,
		);
	}

	/**
	 * @param mixed $range
	 * @return array{0:int,1:int} Start and end minutes, 1440 = midnight.
	 */
	private function range( $range ): array {
		$start = is_array( $range ) ? WallClock::minutes( $range['start'] ?? null ) : null;
		$end   = is_array( $range ) ? WallClock::minutes( $range['end'] ?? null ) : null;

		if ( null === $start || null === $end || $end <= $start ) {
			$this->fail();
		}

		return array( $start, $end );
	}

	private function spanDays( array $dates ): int {
		return (int) ( new DateTimeImmutable( $dates[0] ) )->diff( new DateTimeImmutable( (string) end( $dates ) ) )->days + 1;
	}

	/** @param mixed $date */
	private function date( $date ): string {
		$parsed = is_string( $date ) ? DateTimeImmutable::createFromFormat( '!Y-m-d', $date ) : false;

		if ( ! $parsed || $parsed->format( 'Y-m-d' ) !== $date ) {
			$this->fail();
		}

		return $date;
	}

	/** @throws ValidationException */
	private function fail(): void {
		throw new ValidationException( esc_html__( 'The hours to preview are not valid.', 'solo-booking' ) );
	}
}
