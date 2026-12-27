<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

/**
 * Unsaved hours the owner wants to see on the calendar. Times are minutes from midnight.
 *
 * @since 1.0.0
 */
final class HoursPreviewData {

	/**
	 * Weekday => list of [start, end].
	 *
	 * @since 1.0.0
	 * @var array
	 */
	public array $weekly;

	/**
	 * Unsaved exceptions: type, date, start and end.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	public array $staged;

	/**
	 * Ids of saved exceptions about to be removed.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	public array $skip;

	/**
	 * Days to show, Y-m-d, sorted.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	public array $dates;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param array $weekly Weekday => list of [start, end].
	 * @param array $staged Unsaved exceptions: type, date, start and end.
	 * @param array $skip   Ids of saved exceptions about to be removed.
	 * @param array $dates  Days to show, Y-m-d, sorted.
	 */
	public function __construct( array $weekly, array $staged, array $skip, array $dates ) {
		$this->weekly = $weekly;
		$this->staged = $staged;
		$this->skip   = $skip;
		$this->dates  = $dates;
	}
}
