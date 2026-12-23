<?php
/**
 * Booking helpers for the e2e suite, run through WP-CLI. Prints one JSON document.
 *   wp eval-file bookings.php seed <email> <Y-m-d> <H:i> [paid]
 *   wp eval-file bookings.php seed-at <email> <minutes-from-now> [cash|paid|-] [status|-] [name]
 *   wp eval-file bookings.php seed-client <email> <minutes-from-now> <json options: name, phone, status, service, price, paid, notes>
 *   wp eval-file bookings.php find <email>
 *   wp eval-file bookings.php manage-url <email>
 *   wp eval-file bookings.php purge <email-prefix>
 *   wp eval-file bookings.php clear-limits
 */

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\DTOs\AdminBookingData;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\App\Services\Booking\ManageLinks;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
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
			AdminBookingData::fromArray(
				[
					'booking_type_id' => $type->id,
					'name'            => 'E2E Seeded',
					'phone'           => '5550100',
					'email'           => $args[1],
					'date'            => $args[2],
					'start_time'      => $args[3],
					'payment_status'  => isset( $args[4] ) && 'paid' === $args[4] ? 'paid' : 'unpaid',
				]
			)
		);
		$out     = [
			'id'         => $booking->id,
			'manage_url' => app( ManageLinks::class )->url( $booking ),
		];
		break;

	case 'seed-at':
		$type    = BookingType::offered()->first();
		$start   = new DateTimeImmutable( '@' . ( time() + (int) $args[2] * 60 ), new DateTimeZone( 'UTC' ) );
		$end     = $start->modify( '+' . (int) $type->duration . ' minutes' );
		$payment = null;
		if ( in_array( $args[3] ?? '-', [ 'cash', 'paid' ], true ) ) {
			$payment = Payment::create(
				[
					'amount'  => 1000,
					'method'  => 'cash' === $args[3] ? PaymentMethod::CASH : PaymentMethod::STRIPE,
					'status'  => 'cash' === $args[3] ? PaymentStatus::PENDING : PaymentStatus::COMPLETED,
					'paid_at' => 'cash' === $args[3] ? null : gmdate( 'Y-m-d H:i:s' ),
				]
			);
		}
		$booking = Booking::create(
			[
				'booking_type_id' => $type->id,
				'payment_id'      => $payment ? $payment->id : null,
				'name'            => isset( $args[5] ) ? $args[5] : 'E2E Seeded',
				'phone'           => '5550100',
				'email'           => $args[1],
				'amount'          => (int) $type->price,
				'paid_amount'     => ( $payment && 'paid' === $args[3] ) ? 1000 : 0,
				'start_local'     => $start->format( 'Y-m-d H:i:s' ),
				'end_local'       => $end->format( 'Y-m-d H:i:s' ),
				'start_utc'       => $start->format( 'Y-m-d H:i:s' ),
				'end_utc'         => $end->format( 'Y-m-d H:i:s' ),
				'business_tz'     => 'UTC',
				'status'          => isset( $args[4] ) && '-' !== $args[4] ? $args[4] : BookingStatus::APPROVED,
			]
		);
		app( SlotService::class )->flushCache();
		$out = [ 'id' => $booking->id ];
		break;

	case 'seed-client':
		$options = json_decode( $args[3] ?? '{}', true ) ?: [];
		$type    = isset( $options['service'] )
			? BookingType::query()->where( 'name', $options['service'] )->first()
			: BookingType::offered()->first();
		$start   = new DateTimeImmutable( '@' . ( time() + (int) $args[2] * 60 ), new DateTimeZone( 'UTC' ) );
		$end     = $start->modify( '+' . (int) $type->duration . ' minutes' );
		$paid    = (int) ( $options['paid'] ?? 0 );
		$payment = $paid > 0 ? Payment::create(
			[
				'amount' => $paid,
				'method' => PaymentMethod::STRIPE,
				'status' => PaymentStatus::COMPLETED,
			]
		) : null;
		$booking = Booking::create(
			[
				'booking_type_id' => $type->id,
				'payment_id'      => $payment ? $payment->id : null,
				'name'            => $options['name'] ?? 'E2E Seeded',
				'phone'           => array_key_exists( 'phone', $options ) ? $options['phone'] : '5550100',
				'email'           => $args[1],
				'description'     => $options['notes'] ?? '',
				'amount'          => (int) ( $options['price'] ?? $type->price ),
				'paid_amount'     => $paid,
				'start_local'     => $start->format( 'Y-m-d H:i:s' ),
				'end_local'       => $end->format( 'Y-m-d H:i:s' ),
				'start_utc'       => $start->format( 'Y-m-d H:i:s' ),
				'end_utc'         => $end->format( 'Y-m-d H:i:s' ),
				'business_tz'     => 'UTC',
				'status'          => $options['status'] ?? BookingStatus::APPROVED,
			]
		);
		app( SlotService::class )->flushCache();
		$out = [
			'id'              => $booking->id,
			'booking_type_id' => $type->id,
		];
		break;

	case 'find':
		$booking = $byEmail( $args[1] );
		$out     = $booking ? [
			'id'          => $booking->id,
			'status'      => $booking->status,
			'payment_id'  => $booking->payment_id,
			'start_local' => $booking->start_local,
		] : null;
		break;

	case 'manage-url':
		$out = [ 'manage_url' => app( ManageLinks::class )->url( $byEmail( $args[1] ) ) ];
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
		$out = [ 'purged' => count( $ids ) ];
		break;

	case 'clear-limits':
		$wpdb->query(
			$wpdb->prepare(
				"DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s",
				$wpdb->esc_like( '_transient_sb_rate_' ) . '%',
				$wpdb->esc_like( '_transient_timeout_sb_rate_' ) . '%'
			)
		);
		$out = [ 'cleared' => true ];
		break;

	default:
		WP_CLI::error( "Unknown action {$action}" );
}

echo '@@' . wp_json_encode( $out ) . '@@';
