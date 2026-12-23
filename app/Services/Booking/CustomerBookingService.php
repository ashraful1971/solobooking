<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Settings\SelfServiceSettings;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\Core\Exceptions\ModelNotFoundException;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;

/**
 * What a customer can see and do with their own booking, found by manage token.
 */
class CustomerBookingService {

	private ManageLinks $links;
	private BookingService $bookings;
	private SelfServiceSettings $settings;

	public function __construct( ManageLinks $links, BookingService $bookings, SelfServiceSettings $settings ) {
		$this->links    = $links;
		$this->bookings = $bookings;
		$this->settings = $settings;
	}

	/** @throws ModelNotFoundException */
	public function view( string $token ): array {
		return $this->present( $this->findOrFail( $token ) );
	}

	/**
	 * @throws ModelNotFoundException
	 * @throws ValidationException
	 */
	public function cancel( string $token ): array {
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

		return $this->present( Booking::findOrFail( $booking->id ) );
	}

	private function findOrFail( string $token ): Booking {
		$booking = $this->links->find( $token );

		if ( null === $booking ) {
			throw new ModelNotFoundException( esc_html( Booking::notFoundMessage() ) );
		}

		return $booking;
	}

	private function beforeCutoff( Booking $booking ): bool {
		$utc    = new DateTimeZone( 'UTC' );
		$latest = ( new DateTimeImmutable( (string) $booking->start_utc, $utc ) )->modify( '-' . $this->settings->cancelCutoffHours() . ' hours' );

		return new DateTimeImmutable( 'now', $utc ) < $latest;
	}

	private function present( Booking $booking ): array {
		$type = $booking->bookingType;

		$canCancel = $this->settings->allowCustomerCancel()
			&& BookingStatus::holdsSlot( $booking->status )
			&& $this->beforeCutoff( $booking );

		return array(
			'id'                  => $booking->id,
			'service_name'        => $type ? $type->name : '',
			'start_local'         => $booking->start_local,
			'end_local'           => $booking->end_local,
			'business_tz'         => $booking->business_tz,
			'customer_tz'         => $booking->customer_tz,
			'status'              => $booking->status,
			'can_cancel'          => $canCancel,
			'cancel_cutoff_hours' => $this->settings->cancelCutoffHours(),
			'business_name'       => BusinessProfile::name(),
			'business_email'      => BusinessProfile::email(),
			'amount'              => (int) $booking->amount,
			'paid_amount'         => (int) $booking->paid_amount,
			'payment_method'      => $booking->payment ? $booking->payment->method : null,
		);
	}
}
