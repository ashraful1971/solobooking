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

use Techimium\SoloBooking\App\Constants\BookingSource;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentPurpose;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\DTOs\AdminBookingData;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\App\Services\Booking\ManageLinks;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use function Techimium\SoloBooking\app;

global $wpdb;

$action = $args[0];

$byEmail = static function ( string $email ) {
	return Booking::query()->where( 'email', $email )->first();
};

$pay = static function ( Booking $booking, array $columns ) {
	Payment::create(
		$columns + [
			'booking_id' => $booking->id,
			'purpose'    => PaymentPurpose::whenBooking( $columns['amount'], $booking->amount ),
			'currency'   => $booking->currency,
		]
	);
	$booking->updatePaidAmount();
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
					'payment_status'  => isset( $args[4] ) && $args[4] === 'paid' ? 'paid' : 'unpaid',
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
		$booking = Booking::create(
			[
				'booking_type_id' => $type->id,
				'service_name'    => $type->name,
				'name'            => isset( $args[5] ) ? $args[5] : 'E2E Seeded',
				'phone'           => '5550100',
				'email'           => $args[1],
				'amount'          => (int) $type->price,
				'currency'        => BusinessProfile::currency(),
				'source'          => BookingSource::ADMIN,
				'start_local'     => $start->format( 'Y-m-d H:i:s' ),
				'end_local'       => $end->format( 'Y-m-d H:i:s' ),
				'start_utc'       => $start->format( 'Y-m-d H:i:s' ),
				'end_utc'         => $end->format( 'Y-m-d H:i:s' ),
				'business_tz'     => 'UTC',
				'status'          => isset( $args[4] ) && $args[4] !== '-' ? $args[4] : BookingStatus::APPROVED,
			]
		);
		if ( in_array( $args[3] ?? '-', [ 'cash', 'paid' ], true ) ) {
			$pay(
				$booking,
				[
					'amount'  => 1000,
					'method'  => $args[3] === 'cash' ? PaymentMethod::CASH : PaymentMethod::STRIPE,
					'status'  => $args[3] === 'cash' ? PaymentStatus::PENDING : PaymentStatus::COMPLETED,
					'paid_at' => $args[3] === 'cash' ? null : gmdate( 'Y-m-d H:i:s' ),
				]
			);
		}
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
		$booking = Booking::create(
			[
				'booking_type_id' => $type->id,
				'service_name'    => $type->name,
				'name'            => $options['name'] ?? 'E2E Seeded',
				'phone'           => array_key_exists( 'phone', $options ) ? $options['phone'] : '5550100',
				'email'           => $args[1],
				'description'     => $options['notes'] ?? '',
				'amount'          => (int) ( $options['price'] ?? $type->price ),
				'currency'        => $options['currency'] ?? BusinessProfile::currency(),
				'source'          => BookingSource::ADMIN,
				'start_local'     => $start->format( 'Y-m-d H:i:s' ),
				'end_local'       => $end->format( 'Y-m-d H:i:s' ),
				'start_utc'       => $start->format( 'Y-m-d H:i:s' ),
				'end_utc'         => $end->format( 'Y-m-d H:i:s' ),
				'business_tz'     => 'UTC',
				'status'          => $options['status'] ?? BookingStatus::APPROVED,
			]
		);
		if ( $paid > 0 ) {
			$pay(
				$booking,
				[
					'amount'  => $paid,
					'method'  => PaymentMethod::STRIPE,
					'status'  => PaymentStatus::COMPLETED,
					'paid_at' => gmdate( 'Y-m-d H:i:s' ),
				]
			);
		}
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
			'payment_id'  => $booking->payment ? $booking->payment->id : null,
			'start_local' => $booking->start_local,
		] : null;
		break;

	case 'manage-url':
		$out = [ 'manage_url' => app( ManageLinks::class )->url( $byEmail( $args[1] ) ) ];
		break;

	case 'purge':
		$ids = $wpdb->get_col( $wpdb->prepare( "SELECT id FROM {$wpdb->prefix}sb_bookings WHERE email LIKE %s", $wpdb->esc_like( $args[1] ) . '%' ) );
		foreach ( $ids as $id ) {
			Payment::query()->where( 'booking_id', (int) $id )->delete();
			Booking::findOrFail( (int) $id )->delete();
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
