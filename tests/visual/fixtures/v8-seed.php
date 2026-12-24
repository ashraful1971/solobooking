<?php
/**
 * Seeds the Coast V8 sample business for the visual comparison harness. Run through WP-CLI:
 *   wp eval-file tests/visual/fixtures/v8-seed.php
 * Mirrors design-concepts/coast-v8/{preferences,catalog,schedule}.js: concept day 16 is the
 * business-local today. Picks a DST-free whole-hour timezone in which it is now 07:00–09:00,
 * so the concept's 09:30+ bookings are still upcoming for the server too.
 * Prints @@{"timezone", "today", "clock"}@@ (clock = today 09:15 local, ISO 8601). Idempotent: replaces all plugin data.
 */

use Techimium\SoloBooking\App\Constants\BookingSource;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\DepositType;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentPurpose;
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
	$zone = $offset === 0 ? 'UTC' : sprintf( 'Etc/GMT%+d', -$offset );
	$hour = (int) ( new DateTimeImmutable( 'now', new DateTimeZone( $zone ) ) )->format( 'G' );
	if ( $hour >= 7 && $hour < 9 ) {
		$timezone = $zone;
		break;
	}
}

$tz    = new DateTimeZone( $timezone );
$today = new DateTimeImmutable( 'today', $tz );
$utc   = new DateTimeZone( 'UTC' );

$options = [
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
];
foreach ( $options as $name => $value ) {
	Option::set( $name, $value );
}

$hours = [];
foreach ( [ 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ] as $i => $day ) {
	$hours[ $day ] = $i < 5 ? [
		[
			'start' => '09:00:00',
			'end'   => '17:00:00',
		],
	] : [];
}
Option::set( 'availability', wp_json_encode( $hours ) );

$wpdb->query( "DELETE FROM {$wpdb->prefix}sb_booking_types" );

$catalog = [
	1 => [ 'Strategy session', 'A focused hour to clarify your goals and map out your next steps.', 60, 12000, 15, DepositType::PERCENT, 25, 1 ],
	2 => [ 'Discovery call', 'A quick introduction to your project and a chance to see if we’re a good fit.', 30, 0, 5, '', 0, 1 ],
	3 => [ 'Web design consultation', 'Bring your website and we’ll explore practical improvements to its layout, content and navigation.', 60, 15000, 15, DepositType::FIXED, 5000, 1 ],
	4 => [ 'Portfolio review', 'Get specific feedback on your best work and how to present it to potential clients.', 45, 9000, 10, '', 0, 1 ],
	5 => [ 'Brand workshop', 'Define your audience and map out the voice, colors and visual direction of your brand.', 90, 24000, 30, DepositType::PERCENT, 50, 0 ],
];
// V8 lists newest first, so the catalogue is created last-to-first; tile colours follow the concept.
$tile_colors = [
	1 => 'peach',
	2 => 'lilac',
	3 => 'aqua',
	4 => 'honey',
	5 => 'blue',
];
$types       = [];
foreach ( array_reverse( $catalog, true ) as $key => list( $name, $description, $duration, $price, $buffer, $depositType, $depositAmount, $active ) ) {
	$types[ $key ] = BookingType::create(
		[
			'name'           => $name,
			'description'    => $description,
			'duration'       => $duration,
			'price'          => $price,
			'buffer_time'    => $buffer,
			'deposit_type'   => $depositType,
			'deposit_amount' => $depositAmount,
			'active'         => $active,
			'tile_color'     => $tile_colors[ $key ],
		]
	);
}
ksort( $types );

// [ concept day, start minute, service, name, status, payment ] from schedule.js.
$schedule = [
	[ 16, 570, 1, 'Jordan Ellis', BookingStatus::APPROVED, 'paid' ],
	[ 16, 660, 2, 'Ava Lee', BookingStatus::APPROVED, null ],
	[ 16, 780, 3, 'Oliver Grant', BookingStatus::APPROVED, 'unpaid' ],
	[ 16, 900, 4, 'Sofia Reyes', BookingStatus::APPROVED, null ],
	[ 17, 600, 1, 'Noah Smith', BookingStatus::PENDING, 'unpaid' ],
	[ 17, 810, 4, 'Amelia Stone', BookingStatus::APPROVED, null ],
	[ 18, 600, 2, 'Liam Patel', BookingStatus::APPROVED, null ],
	[ 21, 720, 3, 'Mila Costa', BookingStatus::APPROVED, 'paid' ],
	[ 23, 660, 4, 'Finn Kelly', BookingStatus::APPROVED, null ],
	[ 29, 810, 2, 'Owen Chen', BookingStatus::APPROVED, null ],
	[ 14, 570, 3, 'Leo Reed', BookingStatus::APPROVED, 'paid' ],
	[ 14, 720, 4, 'Ivy Hill', BookingStatus::APPROVED, null ],
	[ 14, 870, 1, 'Riley Young', BookingStatus::APPROVED, 'paid' ],
	[ 15, 630, 2, 'Mia Chen', BookingStatus::APPROVED, null ],
	[ 15, 810, 3, 'Elena West', BookingStatus::APPROVED, 'paid' ],
	[ 15, 900, 4, 'Eli Green', BookingStatus::CANCELLED, null ],
	[ 11, 570, 2, 'Nina Lane', BookingStatus::REJECTED, null ],
	[ 11, 750, 1, 'Daniel Park', BookingStatus::EXPIRED, null ],
	[ 10, 600, 2, 'Nia Davis', BookingStatus::APPROVED, null ],
	[ 10, 810, 1, 'Nora Bell', BookingStatus::APPROVED, 'paid' ],
];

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

foreach ( $schedule as $i => list( $day, $minute, $typeKey, $name, $status, $payment ) ) {
	$type    = $types[ $typeKey ];
	$start   = $today->modify( ( $day - 16 ) . ' days' )->setTime( intdiv( $minute, 60 ), $minute % 60 );
	$end     = $start->modify( '+' . (int) $type->duration . ' minutes' );
	$deposit = $type->deposit_type === DepositType::PERCENT
		? (int) round( $type->price * $type->deposit_amount / 100 )
		: (int) $type->deposit_amount;

	$booking = Booking::create(
		[
			'booking_type_id' => $type->id,
			'service_name'    => $type->name,
			'currency'        => 'USD',
			'source'          => BookingSource::FORM,
			'name'            => $name,
			'email'           => strtolower( str_replace( ' ', '.', $name ) ) . '@example.com',
			'phone'           => '+1 202 555 01' . str_pad( (string) $i, 2, '0', STR_PAD_LEFT ),
			'amount'          => (int) $type->price,
			'start_local'     => $start->format( 'Y-m-d H:i:s' ),
			'end_local'       => $end->format( 'Y-m-d H:i:s' ),
			'start_utc'       => $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'end_utc'         => $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'business_tz'     => $timezone,
			'status'          => $status,
		]
	);
	if ( $payment && $deposit > 0 ) {
		$pay(
			$booking,
			[
				'amount' => $deposit,
				'method' => $payment === 'paid' ? PaymentMethod::STRIPE : PaymentMethod::CASH,
				'status' => $payment === 'paid' ? PaymentStatus::COMPLETED : PaymentStatus::PENDING,
			]
		);
	}
	$bookingIds[ $i + 1 ] = $booking->id;
}

// Payments screen sample (schedule.js fixturePayments / earlierVisits): 18 payments in the last
// 30 days — 14 paid, 2 pending cash, 1 refunded, 1 failed — dated by receipt, not by appointment.
$at    = static fn ( int $day, int $minute ) => $today->modify( ( $day - 16 ) . ' days' )->setTime( intdiv( $minute, 60 ), $minute % 60 )->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
$stamp = static function ( int $paymentId, string $when, bool $paid ) use ( $wpdb ) {
	$wpdb->update(
		Payment::tableName(),
		[
			'created_at' => $when,
			'updated_at' => $when,
			'paid_at'    => $paid ? $when : null,
		],
		[ 'id' => $paymentId ]
	);
};
foreach ( [
	1  => [ 16, 520 ],
	3  => [ 16, 493 ],
	5  => [ 15, 846 ],
	8  => [ 15, 940 ],
	11 => [ 13, 674 ],
	13 => [ 11, 1025 ],
	15 => [ 14, 716 ],
	16 => [ 12, 858 ],
	18 => [ 10, 719 ],
	20 => [ 9, 635 ],
] as $id => list( $day, $minute ) ) {
	$booking = Booking::find( $bookingIds[ $id ] );
	if ( ! $booking->payment ) {
		$pay(
			$booking,
			$id === 16 ? [
				'amount'          => (int) $booking->amount,
				'method'          => PaymentMethod::STRIPE,
				'status'          => PaymentStatus::REFUNDED,
				'refunded_amount' => (int) $booking->amount,
				'transaction_id'  => 'pi_demo_108216',
			] : [
				'amount'         => 3000,
				'method'         => PaymentMethod::STRIPE,
				'status'         => PaymentStatus::REJECTED,
				'transaction_id' => 'pi_demo_108218',
			]
		);
	}
	$payment = $booking->payment;
	if ( $id === 13 ) {
		$payment->update( [ 'method' => PaymentMethod::CASH ] );
	} elseif ( $payment->method === PaymentMethod::STRIPE && ! $payment->transaction_id ) {
		$payment->update( [ 'transaction_id' => 'pi_demo_' . ( 108200 + $id ) ] );
	}
	$stamp( (int) $payment->id, $at( $day, $minute ), $payment->status === PaymentStatus::COMPLETED || $payment->status === PaymentStatus::REFUNDED );
}
foreach ( [ [ 1, 7, 1 ], [ 3, 8, 3 ], [ 4, 4, 4 ], [ 6, 3, 1 ], [ 8, 2, 3 ], [ 1, -4, 3 ], [ 7, -5, 2 ], [ 3, -6, 1 ], [ 4, -12, 1 ], [ 1, -13, 2 ], [ 11, -18, 1 ], [ 15, -19, 3 ], [ 6, -26, 2 ], [ 3, -27, 2 ] ] as $i => list( $client, $day, $typeKey ) ) {
	$type   = $types[ $typeKey ];
	$minute = [ 600, 810, 720 ][ $i % 3 ];
	$start  = $today->modify( ( $day - 16 ) . ' days' )->setTime( intdiv( $minute, 60 ), $minute % 60 );
	$end    = $start->modify( '+' . (int) $type->duration . ' minutes' );
	$first  = Booking::find( $bookingIds[ $client ] );
	if ( Booking::query()->where( 'email', $first->email )->where( 'start_local', $start->format( 'Y-m-d H:i:s' ) )->exists() ) {
		continue;
	}
	$booking = Booking::create(
		[
			'booking_type_id' => $type->id,
			'service_name'    => $type->name,
			'currency'        => 'USD',
			'source'          => BookingSource::FORM,
			'name'            => $first->name,
			'email'           => $first->email,
			'phone'           => $first->phone,
			'amount'          => (int) $type->price,
			'start_local'     => $start->format( 'Y-m-d H:i:s' ),
			'end_local'       => $end->format( 'Y-m-d H:i:s' ),
			'start_utc'       => $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'end_utc'         => $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'business_tz'     => $timezone,
			'status'          => BookingStatus::APPROVED,
		]
	);
	if ( (int) $type->price > 0 ) {
		$pay(
			$booking,
			[
				'amount'         => (int) $type->price,
				'method'         => $i % 2 ? PaymentMethod::CASH : PaymentMethod::STRIPE,
				'status'         => PaymentStatus::COMPLETED,
				'transaction_id' => $i % 2 ? null : 'pi_demo_' . ( 108200 - $i - 1 ),
			]
		);
		$stamp( $booking->payment->id, $at( min( 16, $day ), $minute ), true );
	}
}

// schedule.js earlierVisits(): returning clients' past bookings, paid in full ([ client, concept day, service ]).
$earlier = [
	[ 1, 7, 1 ],
	[ 3, 8, 3 ],
	[ 4, 4, 4 ],
	[ 6, 3, 1 ],
	[ 8, 2, 3 ],
	[ 1, -4, 3 ],
	[ 7, -5, 2 ],
	[ 3, -6, 1 ],
	[ 4, -12, 1 ],
	[ 1, -13, 2 ],
	[ 11, -18, 1 ],
	[ 15, -19, 3 ],
	[ 6, -26, 2 ],
	[ 3, -27, 2 ],
];
foreach ( $earlier as $i => list( $client, $day, $typeKey ) ) {
	$type   = $types[ $typeKey ];
	$name   = $schedule[ $client - 1 ][3];
	$minute = [ 600, 810, 720 ][ $i % 3 ];
	$start  = $today->modify( ( $day - 16 ) . ' days' )->setTime( intdiv( $minute, 60 ), $minute % 60 );
	$end    = $start->modify( '+' . (int) $type->duration . ' minutes' );

	$booking = Booking::create(
		[
			'booking_type_id' => $type->id,
			'service_name'    => $type->name,
			'currency'        => 'USD',
			'source'          => BookingSource::FORM,
			'name'            => $name,
			'email'           => strtolower( str_replace( ' ', '.', $name ) ) . '@example.com',
			'phone'           => '+1 202 555 01' . str_pad( (string) ( $client - 1 ), 2, '0', STR_PAD_LEFT ),
			'amount'          => (int) $type->price,
			'start_local'     => $start->format( 'Y-m-d H:i:s' ),
			'end_local'       => $end->format( 'Y-m-d H:i:s' ),
			'start_utc'       => $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'end_utc'         => $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'business_tz'     => $timezone,
			'status'          => BookingStatus::APPROVED,
		]
	);
	if ( (int) $type->price > 0 ) {
		$pay(
			$booking,
			[
				'amount' => (int) $type->price,
				'method' => $i % 2 ? PaymentMethod::CASH : PaymentMethod::STRIPE,
				'status' => PaymentStatus::COMPLETED,
			]
		);
	}
}

Option::written();
app( SlotService::class )->flushCache();

echo '@@' . wp_json_encode(
	[
		'timezone' => $timezone,
		'today'    => $today->format( 'Y-m-d' ),
		'clock'    => $today->setTime( 9, 15 )->format( DATE_ATOM ),
	]
) . '@@';
