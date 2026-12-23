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
 */
class ManageLinks {

	private BookingPage $page;

	public function __construct( BookingPage $page ) {
		$this->page = $page;
	}

	public function url( Booking $booking ): string {
		return add_query_arg( 'sb_manage', $this->token( $booking ), $this->page->url() );
	}

	public function token( Booking $booking ): string {
		$seed = (string) $booking->manage_seed;

		if ( '' === $seed ) {
			$seed = bin2hex( random_bytes( 32 ) );
			$booking->update( array( 'manage_seed' => $seed ) );
		}

		return $booking->id . '-' . $this->mac( (int) $booking->id, $seed );
	}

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

	private function mac( int $id, string $seed ): string {
		$raw = hash_hmac( 'sha256', $id . '|' . $seed, wp_salt( 'auth' ), true );

		return rtrim( strtr( base64_encode( $raw ), '+/', '-_' ), '=' );
	}
}
