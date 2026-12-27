<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

/**
 * Which payments to list, and in what order.
 *
 * @since 1.0.0
 */
final class PaymentFilters {

	/**
	 * A preset of PaymentFiltersRequest::PERIODS, or null for a custom range.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $period;

	/**
	 * Start of a custom range, Y-m-d.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $from;

	/**
	 * End of a custom range, Y-m-d.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $to;

	/**
	 * One of Payment::STATES; blank for all.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $status;

	/**
	 * One of PaymentMethod; blank for all.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $method;

	/**
	 * Text to find in the client, service or reference; blank for all.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $search;

	/**
	 * A key of Payment::sortable().
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $sort;

	/**
	 * Either asc or desc.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $direction;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param string|null $period    A preset of PaymentFiltersRequest::PERIODS, or null for a custom range.
	 * @param string|null $from      Start of a custom range, Y-m-d.
	 * @param string|null $to        End of a custom range, Y-m-d.
	 * @param string      $status    One of Payment::STATES; blank for all.
	 * @param string      $method    One of PaymentMethod; blank for all.
	 * @param string      $search    Text to find in the client, service or reference; blank for all.
	 * @param string      $sort      A key of Payment::sortable().
	 * @param string      $direction Either asc or desc.
	 */
	public function __construct( ?string $period, ?string $from, ?string $to, string $status, string $method, string $search, string $sort, string $direction ) {
		$this->period    = $period;
		$this->from      = $from;
		$this->to        = $to;
		$this->status    = $status;
		$this->method    = $method;
		$this->search    = $search;
		$this->sort      = $sort;
		$this->direction = $direction;
	}
}
