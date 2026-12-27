<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;

/**
 * A booking opened through its manage link.
 *
 * @since 1.0.0
 */
final class ManagedBooking {

	/**
	 * The booking.
	 *
	 * @since 1.0.0
	 * @var Booking
	 */
	public Booking $booking;

	/**
	 * Whether the customer can still cancel it online.
	 *
	 * @since 1.0.0
	 * @var bool
	 */
	public bool $canCancel;

	/**
	 * Hours before the start from which cancelling online is closed.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	public int $cancelCutoffHours;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking           The booking.
	 * @param bool    $canCancel         Whether the customer can still cancel online.
	 * @param int     $cancelCutoffHours Hours before the start from which cancelling is closed.
	 */
	public function __construct( Booking $booking, bool $canCancel, int $cancelCutoffHours ) {
		$this->booking           = $booking;
		$this->canCancel         = $canCancel;
		$this->cancelCutoffHours = $cancelCutoffHours;
	}
}
