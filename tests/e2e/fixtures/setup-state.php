<?php
/**
 * Puts the site in one onboarding state. Run through WP-CLI:
 *   wp eval-file tests/e2e/fixtures/setup-state.php <state>
 * start | blocked | ready | empty | quiet | incomplete-bookings | existing-page
 *   start                 nothing set up
 *   blocked               service with a deposit + hours, cash off, no Stripe, no page
 *   ready                 service + hours + cash, no page
 *   empty                 everything done, no bookings yet
 *   quiet                 everything done, one booking long ago (nothing today)
 *   incomplete-bookings   a booking exists but there are no hours
 *   existing-page         nothing else, but a published page already holds the shortcode (unrecorded)
 */

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\App\Services\Settings\BookingPage;
use Techimium\SoloBooking\App\Constants\OptionName;
use function Techimium\SoloBooking\app;

$state = isset( $args[0] ) ? $args[0] : 'start';

$mode = 'fresh';
ob_start();
$args = [ 'fresh' ];
require __DIR__ . '/reset.php';
ob_end_clean();

Option::set( 'business_timezone', 'UTC' );
Option::set( 'currency', 'USD' );
Option::set( 'business_name', 'E2E Studio' );

$hours = [];
foreach ( [ 'monday', 'tuesday', 'wednesday', 'thursday', 'friday' ] as $day ) {
	$hours[ $day ] = [
		[
			'start' => '09:00:00',
			'end'   => '17:00:00',
		],
	];
}

$service = static function ( array $overrides = [] ) {
	return BookingType::create(
		array_merge(
			[
				'name'           => 'Strategy session',
				'price'          => 5000,
				'duration'       => 60,
				'deposit_type'   => 'fixed',
				'deposit_amount' => 1000,
				'buffer_time'    => 0,
				'active'         => 1,
			],
			$overrides
		)
	);
};

$page = static function () {
	$id = wp_insert_post(
		[
			'post_type'    => 'page',
			'post_status'  => 'publish',
			'post_title'   => 'Book',
			'post_name'    => 'book',
			'post_content' => '[solo-booking]',
		]
	);
	return (int) $id;
};

$pastBooking = static function ( BookingType $type ) {
	Booking::create(
		[
			'booking_type_id' => $type->id,
			'service_name'    => $type->name,
			'currency'        => 'USD',
			'source'          => 'admin',
			'name'            => 'Past Client',
			'phone'           => '5550100',
			'email'           => 'past-client@example.test',
			'amount'          => (int) $type->price,
			'start_local'     => '2020-01-06 10:00:00',
			'end_local'       => '2020-01-06 11:00:00',
			'start_utc'       => '2020-01-06 10:00:00',
			'end_utc'         => '2020-01-06 11:00:00',
			'business_tz'     => 'UTC',
			'status'          => BookingStatus::APPROVED,
		]
	);
};

switch ( $state ) {
	case 'blocked':
		Option::set( 'accept_cash', '0' );
		Option::set( 'availability', wp_json_encode( $hours ) );
		$service();
		break;

	case 'ready':
		Option::set( 'availability', wp_json_encode( $hours ) );
		$service();
		break;

	case 'empty':
	case 'quiet':
		Option::set( 'availability', wp_json_encode( $hours ) );
		$type = $service();
		Option::set( OptionName::BOOKING_PAGE, (string) $page() );
		if ( $state === 'quiet' ) {
			$pastBooking( $type );
		}
		break;

	case 'incomplete-bookings':
		$type = $service();
		$pastBooking( $type );
		break;

	case 'existing-page':
		$page();
		break;

	default:
		break;
}

Option::written();
app( SlotService::class )->flushCache();
echo "setup-state: {$state}\n";
