<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\DTOs\ManagedBooking;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Settings\SelfServiceSettings;
use Techimium\SoloBooking\Core\Exceptions\ModelNotFoundException;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;

/**
 * What a customer can see and do with their own booking, found by manage token.
 *
 * @since 1.0.0
 */
class CustomerBookingService {

	/**
	 * Creates and reads manage links.
	 *
	 * @since 1.0.0
	 * @var ManageLinks
	 */
	private ManageLinks $links;

	/**
	 * Changes bookings.
	 *
	 * @since 1.0.0
	 * @var BookingService
	 */
	private BookingService $bookings;

	/**
	 * Reads what clients may do themselves.
	 *
	 * @since 1.0.0
	 * @var SelfServiceSettings
	 */
	private SelfServiceSettings $settings;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param ManageLinks         $links    Creates and reads manage links.
	 * @param BookingService      $bookings The bookings.
	 * @param SelfServiceSettings $settings Reads the settings.
	 */
	public function __construct( ManageLinks $links, BookingService $bookings, SelfServiceSettings $settings ) {
		$this->links    = $links;
		$this->bookings = $bookings;
		$this->settings = $settings;
	}

	/**
	 * Get the booking a manage link opens.
	 *
	 * @since 1.0.0
	 *
	 * @param string $token Token from the manage link.
	 * @return ManagedBooking
	 * @throws ModelNotFoundException
	 */
	public function view( string $token ): ManagedBooking {
		return $this->describe( $this->findOrFail( $token ) );
	}

	/**
	 * Cancel the booking a manage link opens.
	 *
	 * @since 1.0.0
	 *
	 * @param string $token Token from the manage link.
	 * @return ManagedBooking
	 * @throws ModelNotFoundException
	 * @throws ValidationException
	 */
	public function cancel( string $token ): ManagedBooking {
		$booking = $this->findOrFail( $token );

		if ( ! $this->settings->allowCustomerCancel() ) {
			throw new ValidationException( esc_html__( 'Online cancellation is not available. Please contact us to cancel.', 'solo-booking' ) );
		}

		if ( ! BookingStatus::holdsSlot( $booking->status ) ) {
			throw new ValidationException( esc_html__( 'This booking can no longer be cancelled.', 'solo-booking' ) );
		}

		if ( ! $this->beforeCutoff( $booking ) ) {
			$hours = $this->settings->cancelCutoffHours();

			throw new ValidationException(
				0 === $hours
					? esc_html__( 'This booking has already started, so it can no longer be cancelled online.', 'solo-booking' )
					/* translators: %d: number of hours */
					: esc_html( sprintf( _n( 'Bookings can only be cancelled online more than %d hour before they start. Please contact us.', 'Bookings can only be cancelled online more than %d hours before they start. Please contact us.', $hours, 'solo-booking' ), $hours ) )
			);
		}

		$this->bookings->cancel( (int) $booking->id, true );

		return $this->describe( Booking::findOrFail( $booking->id ) );
	}

	/**
	 * Find the booking a token belongs to.
	 *
	 * @since 1.0.0
	 *
	 * @param string $token Token from the manage link.
	 * @return Booking
	 */
	private function findOrFail( string $token ): Booking {
		$booking = $this->links->find( $token );

		if ( null === $booking ) {
			throw new ModelNotFoundException( esc_html( Booking::notFoundMessage() ) );
		}

		return $booking;
	}

	/**
	 * Check whether it is early enough to cancel.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return bool
	 */
	private function beforeCutoff( Booking $booking ): bool {
		$utc    = new DateTimeZone( 'UTC' );
		$latest = ( new DateTimeImmutable( (string) $booking->start_utc, $utc ) )->modify( '-' . $this->settings->cancelCutoffHours() . ' hours' );

		return new DateTimeImmutable( 'now', $utc ) < $latest;
	}

	/**
	 * Add what the customer may still do to a booking.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return ManagedBooking
	 */
	private function describe( Booking $booking ): ManagedBooking {
		return new ManagedBooking(
			$booking,
			$this->settings->allowCustomerCancel() && BookingStatus::holdsSlot( $booking->status ) && $this->beforeCutoff( $booking ),
			$this->settings->cancelCutoffHours()
		);
	}
}
