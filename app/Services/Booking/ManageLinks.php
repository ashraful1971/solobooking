<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Settings\BookingPage;

/**
 * The customer's unguessable "manage booking" link.
 *
 * Each booking holds a random 32-byte seed (random_bytes). The token is
 * "<id>-<HMAC-SHA256(id|seed, site salt)>": the database alone cannot produce a
 * working link, and the same link can be put in every email about the booking
 * (confirmation, reminder, reschedule) without ever being stored in the clear.
 * Tokens are compared with hash_equals().
 *
 * @since 1.0.0
 */
class ManageLinks {

	/**
	 * Knows where the booking form is.
	 *
	 * @since 1.0.0
	 * @var BookingPage
	 */
	private BookingPage $page;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingPage $page Page number, starting at 1.
	 */
	public function __construct( BookingPage $page ) {
		$this->page = $page;
	}

	/**
	 * Get the link a client manages their booking with.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return string
	 */
	public function url( Booking $booking ): string {
		return add_query_arg( 'sb_manage', $this->token( $booking ), $this->page->url() );
	}

	/**
	 * Get the token of a booking.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return string
	 */
	public function token( Booking $booking ): string {
		$seed = (string) $booking->manage_seed;

		if ( '' === $seed ) {
			$seed = bin2hex( random_bytes( 32 ) );
			$booking->update( [ 'manage_seed' => $seed ] );
		}

		return $booking->id . '-' . $this->mac( (int) $booking->id, $seed );
	}

	/**
	 * Find the booking a token belongs to, null when it is not valid.
	 *
	 * @since 1.0.0
	 *
	 * @param string $token Token from the manage link.
	 * @return Booking|null
	 */
	public function find( string $token ): ?Booking {
		if ( ! preg_match( '/^(\d+)-([A-Za-z0-9_-]{43})$/', $token, $parts ) ) {
			return null;
		}

		$booking = Booking::find( (int) $parts[1] );

		if ( ! $booking || '' === (string) $booking->manage_seed ) {
			return null;
		}

		return hash_equals( $this->mac( (int) $booking->id, (string) $booking->manage_seed ), $parts[2] ) ? $booking : null;
	}

	/**
	 * Sign an id and its seed.
	 *
	 * @since 1.0.0
	 *
	 * @param int    $id   Id of the record.
	 * @param string $seed Random part of the token, stored with the booking.
	 * @return string
	 */
	private function mac( int $id, string $seed ): string {
		$raw = hash_hmac( 'sha256', $id . '|' . $seed, wp_salt( 'auth' ), true );

		return rtrim( strtr( base64_encode( $raw ), '+/', '-_' ), '=' );
	}
}
