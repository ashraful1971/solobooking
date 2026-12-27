<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

/**
 * Time off or extra hours on one business-local day.
 *
 * @since 1.0.0
 */
final class ScheduleExceptionData {

	/**
	 * One of ExceptionType.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $type;

	/**
	 * Day, Y-m-d.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $date;

	/**
	 * Start time, or null for the whole day.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $startTime;

	/**
	 * End time, or null for the whole day.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $endTime;

	/**
	 * What the owner calls it.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $title;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param string      $type      One of ExceptionType.
	 * @param string      $date      Day, Y-m-d.
	 * @param string|null $startTime Start time, or null for the whole day.
	 * @param string|null $endTime   End time, or null for the whole day.
	 * @param string|null $title     What the owner calls it.
	 */
	public function __construct( string $type, string $date, ?string $startTime, ?string $endTime, ?string $title ) {
		$this->type      = $type;
		$this->date      = $date;
		$this->startTime = $startTime;
		$this->endTime   = $endTime;
		$this->title     = $title;
	}
}
