<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use Techimium\SoloBooking\App\Constants\ExceptionType;
use Techimium\SoloBooking\App\DTOs\HoursPreviewData;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\FormRequest;
use Techimium\SoloBooking\Core\Support\WallClock;

/**
 * Unsaved hours from the Settings draft: weekly ranges, staged date entries, saved
 * entries being removed and the local dates to show.
 *
 * @since 1.0.0
 */
class HoursPreviewRequest extends FormRequest {

	/**
	 * Most dates in one preview.
	 *
	 * @since 1.0.0
	 */
	public const MAX_DATES = 31;

	/**
	 * Weekday names, Sunday first.
	 *
	 * @since 1.0.0
	 */
	private const DAYS = [ 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday' ];

	/**
	 * The checked and converted input.
	 *
	 * @since 1.0.0
	 * @var HoursPreviewData
	 */
	private HoursPreviewData $preview;

	/**
	 * Get the validation rules. The nested values are checked while they are converted.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string[]>
	 */
	public function rules(): array {
		return [
			'availability' => [ 'nullable', 'array' ],
			'creates'      => [ 'nullable', 'array' ],
			'deletes'      => [ 'nullable', 'array' ],
			'dates'        => [ 'nullable', 'array' ],
		];
	}

	/**
	 * Get the hours to preview.
	 *
	 * @since 1.0.0
	 *
	 * @return HoursPreviewData
	 */
	public function toDto(): HoursPreviewData {
		return $this->preview;
	}

	/**
	 * Treat a single value as a list of one.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	protected function prepareForValidation(): void {
		foreach ( array_keys( $this->rules() ) as $field ) {
			$this->input[ $field ] = (array) $this->input( $field );
		}
	}

	/**
	 * Convert the nested values, rejecting any that is malformed.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 * @throws ValidationException When a range, exception or date is malformed.
	 */
	protected function passedValidation(): void {
		$weekly = [];
		foreach ( self::DAYS as $day ) {
			// Overlaps are merged by the projection: a draft with an error can still be previewed.
			foreach ( (array) ( $this->input( 'availability', [] )[ $day ] ?? [] ) as $range ) {
				$weekly[ $day ][] = $this->range( $range );
			}
		}

		$staged = [];
		foreach ( $this->input( 'creates', [] ) as $entry ) {
			if ( ! is_array( $entry ) || ! ExceptionType::isValid( (string) ( $entry['type'] ?? '' ) ) ) {
				$this->fail();
			}

			[ $start, $end ] = $this->range( $entry );
			$staged[]        = [
				'type'  => $entry['type'],
				'date'  => $this->date( $entry['date'] ?? null ),
				'start' => $start,
				'end'   => $end,
			];
		}

		$dates = array_values( array_unique( array_map( [ $this, 'date' ], $this->input( 'dates', [] ) ) ) );
		sort( $dates );

		if ( ! $dates || count( $dates ) > self::MAX_DATES || $this->spanDays( $dates ) > Period::MAX_DAYS ) {
			$this->fail();
		}

		$this->preview = new HoursPreviewData( $weekly, $staged, array_map( 'intval', $this->input( 'deletes', [] ) ), $dates );
	}

	/**
	 * Convert a range to minutes.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $range Range as it was sent: `{start, end}`.
	 * @return array{0:int,1:int} Start and end minutes, 1440 = midnight.
	 */
	private function range( $range ): array {
		$start = is_array( $range ) ? WallClock::minutes( $range['start'] ?? null ) : null;
		$end   = is_array( $range ) ? WallClock::minutes( $range['end'] ?? null ) : null;

		if ( $start === null || $end === null || $end <= $start ) {
			$this->fail();
		}

		return [ $start, $end ];
	}

	/**
	 * Count the days from the first date to the last.
	 *
	 * @since 1.0.0
	 *
	 * @param array $dates Dates, Y-m-d.
	 * @return int
	 */
	private function spanDays( array $dates ): int {
		return (int) ( new DateTimeImmutable( $dates[0] ) )->diff( new DateTimeImmutable( (string) end( $dates ) ) )->days + 1;
	}

	/**
	 * Check a date.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $date Date as it was sent.
	 * @return string
	 */
	private function date( $date ): string {
		$parsed = is_string( $date ) ? DateTimeImmutable::createFromFormat( '!Y-m-d', $date ) : false;

		if ( ! $parsed || $parsed->format( 'Y-m-d' ) !== $date ) {
			$this->fail();
		}

		return $date;
	}

	/**
	 * Reject the request.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 * @throws ValidationException
	 */
	private function fail(): void {
		throw new ValidationException( esc_html__( 'The hours to preview are not valid.', 'solo-booking' ) );
	}
}
