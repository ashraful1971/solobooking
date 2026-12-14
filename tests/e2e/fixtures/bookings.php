<?php
/**
 * Booking helpers for the e2e suite, run through WP-CLI. Prints one JSON document.
 *   wp eval-file bookings.php seed <email> <Y-m-d> <H:i> [paid]
 *   wp eval-file bookings.php find <email>
 *   wp eval-file bookings.php manage-url <email>
 *   wp eval-file bookings.php purge <email-prefix>
 *   wp eval-file bookings.php clear-limits
 */

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\BookingService;
use Techimium\SoloBooking\App\Services\ManageLinks;
use Techimium\SoloBooking\App\Services\SlotService;
use function Techimium\SoloBooking\app;

global $wpdb;

$action = $args[0];

$byEmail = static function ( string $email ) {
	return Booking::query()->where( 'email', $email )->first();
};

switch ( $action ) {
	case 'seed':
		$type    = BookingType::offered()->first();
		$booking = app( BookingService::class )->createFromAdmin(
			array(
				'booking_type_id' => $type->id,
				'name'            => 'E2E Seeded',
				'phone'           => '5550100',
				'email'           => $args[1],
				'date'            => $args[2],
				'start_time'      => $args[3],
				'payment_status'  => isset( $args[4] ) && 'paid' === $args[4] ? 'paid' : 'unpaid',
			)
		);
		$out     = array( 'id' => $booking->id, 'manage_url' => app( ManageLinks::class )->url( $booking ) );
		break;

	case 'find':
		$booking = $byEmail( $args[1] );
		$out     = $booking ? array( 'id' => $booking->id, 'status' => $booking->status, 'payment_id' => $booking->payment_id, 'start_local' => $booking->start_local ) : null;
		break;

	case 'manage-url':
		$out = array( 'manage_url' => app( ManageLinks::class )->url( $byEmail( $args[1] ) ) );
		break;

	case 'purge':
		$ids = $wpdb->get_col( $wpdb->prepare( "SELECT id FROM {$wpdb->prefix}sb_bookings WHERE email LIKE %s", $wpdb->esc_like( $args[1] ) . '%' ) );
		foreach ( $ids as $id ) {
			$booking = Booking::findOrFail( (int) $id );
			$booking->delete();
			if ( $booking->payment_id ) {
				Payment::query()->where( 'id', $booking->payment_id )->delete();
			}
		}
		app( SlotService::class )->flushCache();
		$out = array( 'purged' => count( $ids ) );
		break;

	case 'clear-limits':
		$wpdb->query(
			$wpdb->prepare(
				"DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s",
				$wpdb->esc_like( '_transient_sb_rate_' ) . '%',
				$wpdb->esc_like( '_transient_timeout_sb_rate_' ) . '%'
			)
		);
		$out = array( 'cleared' => true );
		break;

	default:
		WP_CLI::error( "Unknown action {$action}" );
}

echo '@@' . wp_json_encode( $out ) . '@@';
