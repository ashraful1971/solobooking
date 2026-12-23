<?php
/**
 * Seeds the Coast V8 sample business for the visual comparison harness. Run through WP-CLI:
 *   wp eval-file tests/visual/fixtures/v8-seed.php
 * Mirrors design-concepts/coast-v8/{preferences,catalog,schedule}.js: concept day 16 is the
 * business-local today. Picks a DST-free whole-hour timezone in which it is now 07:00–09:00,
 * so the concept's 09:30+ bookings are still upcoming for the server too.
 * Prints @@{"timezone", "today", "clock"}@@ (clock = today 09:15 local, ISO 8601). Idempotent: replaces all plugin data.
 */

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\DepositType;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use function Techimium\SoloBooking\app;

global $wpdb;

require dirname( __DIR__, 2 ) . '/e2e/fixtures/reset.php';

$timezone = null;
for ( $offset = -12; $offset <= 14; $offset++ ) {
	$zone = 0 === $offset ? 'UTC' : sprintf( 'Etc/GMT%+d', -$offset );
	$hour = (int) ( new DateTimeImmutable( 'now', new DateTimeZone( $zone ) ) )->format( 'G' );
	if ( $hour >= 7 && $hour < 9 ) {
		$timezone = $zone;
		break;
	}
}

$tz    = new DateTimeZone( $timezone );
$today = new DateTimeImmutable( 'today', $tz );
$utc   = new DateTimeZone( 'UTC' );

$options = array(
	'name'                  => 'Maya Bennett',
	'business_name'         => 'Bennett Design Studio',
	'admin_email'           => 'maya@example.com',
	'bio'                   => 'I’m Maya, an independent web designer. I help small businesses build thoughtful, easy-to-use websites.',
	'business_timezone'     => $timezone,
	'currency'              => 'USD',
	'accept_cash'           => '1',
	'min_notice'            => '1',
	'max_advance'           => '30',
	'allow_customer_cancel' => '1',
	'cancel_cutoff_hours'   => '24',
	'notif_new_booking'     => 'true',
	'reminder_hours'        => '24',
	'success_message'       => 'Thank you! Your booking is confirmed.',
);
foreach ( $options as $name => $value ) {
	Option::set( $name, $value );
}

$hours = array();
foreach ( array( 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ) as $i => $day ) {
	$hours[ $day ] = $i < 5 ? array( array( 'start' => '09:00:00', 'end' => '17:00:00' ) ) : array();
}
Option::set( 'availability', wp_json_encode( $hours ) );

$wpdb->query( "DELETE FROM {$wpdb->prefix}sb_booking_types" );

$catalog = array(
	1 => array( 'Strategy session', 'A focused hour to clarify your goals and map out your next steps.', 60, 12000, 15, DepositType::PERCENT, 25, 1 ),
	2 => array( 'Discovery call', 'A quick introduction to your project and a chance to see if we’re a good fit.', 30, 0, 5, '', 0, 1 ),
	3 => array( 'Web design consultation', 'Bring your website and we’ll explore practical improvements to its layout, content and navigation.', 60, 15000, 15, DepositType::FIXED, 5000, 1 ),
	4 => array( 'Portfolio review', 'Get specific feedback on your best work and how to present it to potential clients.', 45, 9000, 10, '', 0, 1 ),
	5 => array( 'Brand workshop', 'Define your audience and map out the voice, colors and visual direction of your brand.', 90, 24000, 30, DepositType::PERCENT, 50, 0 ),
);
// V8 lists newest first, so the catalogue is created last-to-first; tile colours follow the concept.
$tile_colors = array( 1 => 'peach', 2 => 'lilac', 3 => 'aqua', 4 => 'honey', 5 => 'blue' );
$types       = array();
foreach ( array_reverse( $catalog, true ) as $key => list( $name, $description, $duration, $price, $buffer, $depositType, $depositAmount, $active ) ) {
	$types[ $key ] = BookingType::create(
		array(
			'name'           => $name,
			'description'    => $description,
			'duration'       => $duration,
			'price'          => $price,
			'buffer_time'    => $buffer,
			'deposit_type'   => $depositType,
			'deposit_amount' => $depositAmount,
			'active'         => $active,
			'tile_color'     => $tile_colors[ $key ],
		)
	);
}
ksort( $types );

// [ concept day, start minute, service, name, status, payment ] from schedule.js.
$schedule = array(
	array( 16, 570, 1, 'Jordan Ellis', BookingStatus::APPROVED, 'paid' ),
	array( 16, 660, 2, 'Ava Lee', BookingStatus::APPROVED, null ),
	array( 16, 780, 3, 'Oliver Grant', BookingStatus::APPROVED, 'unpaid' ),
	array( 16, 900, 4, 'Sofia Reyes', BookingStatus::APPROVED, null ),
	array( 17, 600, 1, 'Noah Smith', BookingStatus::PENDING, 'unpaid' ),
	array( 17, 810, 4, 'Amelia Stone', BookingStatus::APPROVED, null ),
	array( 18, 600, 2, 'Liam Patel', BookingStatus::APPROVED, null ),
	array( 21, 720, 3, 'Mila Costa', BookingStatus::APPROVED, 'paid' ),
	array( 23, 660, 4, 'Finn Kelly', BookingStatus::APPROVED, null ),
	array( 29, 810, 2, 'Owen Chen', BookingStatus::APPROVED, null ),
	array( 14, 570, 3, 'Leo Reed', BookingStatus::APPROVED, 'paid' ),
	array( 14, 720, 4, 'Ivy Hill', BookingStatus::APPROVED, null ),
	array( 14, 870, 1, 'Riley Young', BookingStatus::APPROVED, 'paid' ),
	array( 15, 630, 2, 'Mia Chen', BookingStatus::APPROVED, null ),
	array( 15, 810, 3, 'Elena West', BookingStatus::APPROVED, 'paid' ),
	array( 15, 900, 4, 'Eli Green', BookingStatus::CANCELLED, null ),
	array( 11, 570, 2, 'Nina Lane', BookingStatus::REJECTED, null ),
	array( 11, 750, 1, 'Daniel Park', BookingStatus::EXPIRED, null ),
	array( 10, 600, 2, 'Nia Davis', BookingStatus::APPROVED, null ),
	array( 10, 810, 1, 'Nora Bell', BookingStatus::APPROVED, 'paid' ),
);

foreach ( $schedule as $i => list( $day, $minute, $typeKey, $name, $status, $payment ) ) {
	$type    = $types[ $typeKey ];
	$start   = $today->modify( ( $day - 16 ) . ' days' )->setTime( intdiv( $minute, 60 ), $minute % 60 );
	$end     = $start->modify( '+' . (int) $type->duration . ' minutes' );
	$deposit = DepositType::PERCENT === $type->deposit_type
		? (int) round( $type->price * $type->deposit_amount / 100 )
		: (int) $type->deposit_amount;

	$paymentId = null;
	if ( $payment && $deposit > 0 ) {
		$paymentId = Payment::create(
			array(
				'amount' => $deposit,
				'method' => 'paid' === $payment ? PaymentMethod::STRIPE : PaymentMethod::CASH,
				'status' => 'paid' === $payment ? PaymentStatus::COMPLETED : PaymentStatus::PENDING,
			)
		)->id;
	}

	$bookingIds[ $i + 1 ] = Booking::create(
		array(
			'booking_type_id' => $type->id,
			'payment_id'      => $paymentId,
			'name'            => $name,
			'email'           => strtolower( str_replace( ' ', '.', $name ) ) . '@example.com',
			'phone'           => '+1 202 555 01' . str_pad( (string) $i, 2, '0', STR_PAD_LEFT ),
			'amount'          => (int) $type->price,
			'paid_amount'     => 'paid' === $payment ? $deposit : 0,
			'start_local'     => $start->format( 'Y-m-d H:i:s' ),
			'end_local'       => $end->format( 'Y-m-d H:i:s' ),
			'start_utc'       => $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'end_utc'         => $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'business_tz'     => $timezone,
			'status'          => $status,
		)
	)->id;
}

// Payments screen sample (schedule.js fixturePayments / earlierVisits): 18 payments in the last
// 30 days — 14 paid, 2 pending cash, 1 refunded, 1 failed — dated by receipt, not by appointment.
$at = static fn ( int $day, int $minute ) => $today->modify( ( $day - 16 ) . ' days' )->setTime( intdiv( $minute, 60 ), $minute % 60 )->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
$stamp = static function ( int $paymentId, string $when, bool $paid ) use ( $wpdb ) {
	$wpdb->update( Payment::tableName(), array( 'created_at' => $when, 'updated_at' => $when, 'paid_at' => $paid ? $when : null ), array( 'id' => $paymentId ) );
};
foreach ( array( 1 => array( 16, 520 ), 3 => array( 16, 493 ), 5 => array( 15, 846 ), 8 => array( 15, 940 ), 11 => array( 13, 674 ), 13 => array( 11, 1025 ), 15 => array( 14, 716 ), 16 => array( 12, 858 ), 18 => array( 10, 719 ), 20 => array( 9, 635 ) ) as $id => list( $day, $minute ) ) {
	$booking = Booking::find( $bookingIds[ $id ] );
	if ( ! $booking->payment_id ) {
		$booking->update( array( 'payment_id' => Payment::create( 16 === $id ? array( 'amount' => (int) $booking->amount, 'method' => PaymentMethod::STRIPE, 'status' => PaymentStatus::REFUNDED, 'refunded_amount' => (int) $booking->amount, 'transaction_id' => 'pi_demo_108216' ) : array( 'amount' => 3000, 'method' => PaymentMethod::STRIPE, 'status' => PaymentStatus::REJECTED, 'transaction_id' => 'pi_demo_108218' ) )->id ) );
	}
	$payment = Payment::find( $booking->payment_id );
	if ( 13 === $id ) {
		$payment->update( array( 'method' => PaymentMethod::CASH ) );
	} elseif ( PaymentMethod::STRIPE === $payment->method && ! $payment->transaction_id ) {
		$payment->update( array( 'transaction_id' => 'pi_demo_' . ( 108200 + $id ) ) );
	}
	$stamp( (int) $payment->id, $at( $day, $minute ), PaymentStatus::COMPLETED === $payment->status || PaymentStatus::REFUNDED === $payment->status );
}
foreach ( array( array( 1, 7, 1 ), array( 3, 8, 3 ), array( 4, 4, 4 ), array( 6, 3, 1 ), array( 8, 2, 3 ), array( 1, -4, 3 ), array( 7, -5, 2 ), array( 3, -6, 1 ), array( 4, -12, 1 ), array( 1, -13, 2 ), array( 11, -18, 1 ), array( 15, -19, 3 ), array( 6, -26, 2 ), array( 3, -27, 2 ) ) as $i => list( $client, $day, $typeKey ) ) {
	$type   = $types[ $typeKey ];
	$minute = array( 600, 810, 720 )[ $i % 3 ];
	$start  = $today->modify( ( $day - 16 ) . ' days' )->setTime( intdiv( $minute, 60 ), $minute % 60 );
	$end    = $start->modify( '+' . (int) $type->duration . ' minutes' );
	$first  = Booking::find( $bookingIds[ $client ] );
	if ( Booking::query()->where( 'email', $first->email )->where( 'start_local', $start->format( 'Y-m-d H:i:s' ) )->exists() ) {
		continue;
	}
	$paymentId = null;
	if ( (int) $type->price > 0 ) {
		$paymentId = Payment::create( array( 'amount' => (int) $type->price, 'method' => $i % 2 ? PaymentMethod::CASH : PaymentMethod::STRIPE, 'status' => PaymentStatus::COMPLETED ) )->id;
		if ( 0 === $i % 2 ) {
			Payment::find( $paymentId )->update( array( 'transaction_id' => 'pi_demo_' . ( 108200 - $i - 1 ) ) );
		}
		$stamp( $paymentId, $at( min( 16, $day ), $minute ), true );
	}
	Booking::create(
		array(
			'booking_type_id' => $type->id,
			'payment_id'      => $paymentId,
			'name'            => $first->name,
			'email'           => $first->email,
			'phone'           => $first->phone,
			'amount'          => (int) $type->price,
			'paid_amount'     => (int) $type->price,
			'start_local'     => $start->format( 'Y-m-d H:i:s' ),
			'end_local'       => $end->format( 'Y-m-d H:i:s' ),
			'start_utc'       => $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'end_utc'         => $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'business_tz'     => $timezone,
			'status'          => BookingStatus::APPROVED,
		)
	);
}

// schedule.js earlierVisits(): returning clients' past bookings, paid in full ([ client, concept day, service ]).
$earlier = array(
	array( 1, 7, 1 ),
	array( 3, 8, 3 ),
	array( 4, 4, 4 ),
	array( 6, 3, 1 ),
	array( 8, 2, 3 ),
	array( 1, -4, 3 ),
	array( 7, -5, 2 ),
	array( 3, -6, 1 ),
	array( 4, -12, 1 ),
	array( 1, -13, 2 ),
	array( 11, -18, 1 ),
	array( 15, -19, 3 ),
	array( 6, -26, 2 ),
	array( 3, -27, 2 ),
);
foreach ( $earlier as $i => list( $client, $day, $typeKey ) ) {
	$type   = $types[ $typeKey ];
	$name   = $schedule[ $client - 1 ][3];
	$minute = array( 600, 810, 720 )[ $i % 3 ];
	$start  = $today->modify( ( $day - 16 ) . ' days' )->setTime( intdiv( $minute, 60 ), $minute % 60 );
	$end    = $start->modify( '+' . (int) $type->duration . ' minutes' );

	$paymentId = null;
	if ( (int) $type->price > 0 ) {
		$paymentId = Payment::create(
			array(
				'amount' => (int) $type->price,
				'method' => $i % 2 ? PaymentMethod::CASH : PaymentMethod::STRIPE,
				'status' => PaymentStatus::COMPLETED,
			)
		)->id;
	}

	Booking::create(
		array(
			'booking_type_id' => $type->id,
			'payment_id'      => $paymentId,
			'name'            => $name,
			'email'           => strtolower( str_replace( ' ', '.', $name ) ) . '@example.com',
			'phone'           => '+1 202 555 01' . str_pad( (string) ( $client - 1 ), 2, '0', STR_PAD_LEFT ),
			'amount'          => (int) $type->price,
			'paid_amount'     => (int) $type->price,
			'start_local'     => $start->format( 'Y-m-d H:i:s' ),
			'end_local'       => $end->format( 'Y-m-d H:i:s' ),
			'start_utc'       => $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'end_utc'         => $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'business_tz'     => $timezone,
			'status'          => BookingStatus::APPROVED,
		)
	);
}

Option::written();
app( SlotService::class )->flushCache();

echo '@@' . wp_json_encode( array(
		'timezone' => $timezone,
		'today'    => $today->format( 'Y-m-d' ),
		'clock'    => $today->setTime( 9, 15 )->format( DATE_ATOM ),
	) ) . '@@';
