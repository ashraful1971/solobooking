<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;

/** A booking opened through its manage link. */
final class ManagedBooking {

	/** The booking. */
	public Booking $booking;

	/** Whether the customer can still cancel it online. */
	public bool $canCancel;

	/** Hours before the start from which cancelling online is closed. */
	public int $cancelCutoffHours;

	/** Constructor. */
	public function __construct( Booking $booking, bool $canCancel, int $cancelCutoffHours ) {
		$this->booking           = $booking;
		$this->canCancel         = $canCancel;
		$this->cancelCutoffHours = $cancelCutoffHours;
	}
}
