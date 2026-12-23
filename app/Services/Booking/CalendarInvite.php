<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Support\Ics;

/**
 * The .ics file attached to emails about a booking's time.
 *
 * @since 1.0.0
 */
class CalendarInvite {

	/**
	 * Create the file, hand its path to $send, then delete it.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking  $booking The booking.
	 * @param string   $service Name of the booked service.
	 * @param callable $send    Receives the paths to attach, none when the file could not be written.
	 * @return void
	 */
	public function attach( Booking $booking, string $service, callable $send ): void {
		$path = $this->write( $booking, $service );

		try {
			$send( null === $path ? [] : [ $path ] );
		} finally {
			if ( null !== $path && file_exists( $path ) ) {
				wp_delete_file( $path );
			}
		}
	}

	/**
	 * Write the invite to a temporary file; null when it cannot be written.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @param string  $service Name of the booked service, '' when it no longer exists.
	 * @return string|null
	 */
	private function write( Booking $booking, string $service ): ?string {
		$host = wp_parse_url( get_site_url(), PHP_URL_HOST );
		$ics  = Ics::forBooking(
			$booking,
			$service,
			(string) get_bloginfo( 'name' ),
			is_string( $host ) ? $host : 'solo-booking',
			(string) get_option( 'admin_email' ),
			/* translators: 1: customer name, 2: business name */
			sprintf( __( 'Booking for %1$s with %2$s.', 'solo-booking' ), (string) $booking->name, (string) get_bloginfo( 'name' ) )
		);

		$path = trailingslashit( get_temp_dir() ) . 'solo-booking-' . (int) $booking->id . '-' . wp_generate_password( 8, false ) . '.ics';

		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- transient .ics in the system temp dir
		return false !== file_put_contents( $path, $ics ) ? $path : null;
	}
}
