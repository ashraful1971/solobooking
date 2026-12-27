<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;

/**
 * The outcome of a booking made with the booking form.
 *
 * @since 1.0.0
 */
final class BookingConfirmation {

	/**
	 * The stored booking.
	 *
	 * @since 1.0.0
	 * @var Booking
	 */
	public Booking $booking;

	/**
	 * Stripe client secret when the visitor still has to pay by card.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $clientSecret;

	/**
	 * Token of the visitor's manage-booking link.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $manageToken;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking     $booking      The stored booking.
	 * @param string|null $clientSecret Stripe client secret, when a card payment is due.
	 * @param string      $manageToken  Token of the manage-booking link.
	 */
	public function __construct( Booking $booking, ?string $clientSecret, string $manageToken ) {
		$this->booking      = $booking;
		$this->clientSecret = $clientSecret;
		$this->manageToken  = $manageToken;
	}
}
