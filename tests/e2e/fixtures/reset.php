<?php
/**
 * Resets Solo Booking data for the e2e suite. Run through WP-CLI:
 *   wp eval-file tests/e2e/fixtures/reset.php [fixture|fresh]
 * "fixture" (default) leaves one service, Mon-Sun 09:00-17:00 hours, cash only and a booking page.
 * "fresh" leaves the plugin as a brand-new install would be: no service, no hours, no page.
 */

use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\App\Services\Settings\BookingPage;
use Techimium\SoloBooking\App\Constants\OptionName;
use function Techimium\SoloBooking\app;

global $wpdb;

$mode = isset( $args[0] ) ? $args[0] : 'fixture';

foreach ( [ 'sb_payments', 'sb_bookings', 'sb_schedule_exceptions', 'sb_booking_types', 'sb_options' ] as $table ) {
	$wpdb->query( "DELETE FROM {$wpdb->prefix}{$table}" );
}

$wpdb->query(
	$wpdb->prepare(
		"DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s",
		$wpdb->esc_like( '_transient_sb_' ) . '%',
		$wpdb->esc_like( '_transient_timeout_sb_' ) . '%'
	)
);

foreach ( get_posts(
	[
		'post_type'   => 'page',
		'post_status' => 'any',
		'numberposts' => -1,
		's'           => 'solo-booking',
	]
) as $page ) {
	if ( has_shortcode( $page->post_content, 'solo-booking' ) || has_block( 'solo-booking/booking-form', $page ) ) {
		wp_delete_post( $page->ID, true );
	}
}

Option::written();
app( SlotService::class )->flushCache();

if ( $mode === 'fresh' ) {
	echo "reset: fresh\n";
	return;
}

Option::set( 'business_timezone', 'UTC' );
Option::set( 'timezone_mode', 'business' );
Option::set( 'currency', 'USD' );
Option::set( 'min_notice', '1' );
Option::set( 'max_advance', '30' );
Option::set( 'accept_cash', '1' );
Option::set( 'allow_customer_cancel', '1' );
Option::set( 'cancel_cutoff_hours', '0' );
Option::set( 'business_name', 'E2E Studio' );

$hours = [];
foreach ( [ 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday' ] as $day ) {
	$hours[ $day ] = [
		[
			'start' => '09:00:00',
			'end'   => '17:00:00',
		],
	];
}
Option::set( 'availability', wp_json_encode( $hours ) );

BookingType::create(
	[
		'name'           => 'E2E Consultation',
		'description'    => 'Fixture service for the browser suite',
		'price'          => 5000,
		'duration'       => 30,
		'deposit_type'   => 'fixed',
		'deposit_amount' => 1000,
		'buffer_time'    => 0,
		'active'         => 1,
	]
);

$page = wp_insert_post(
	[
		'post_type'    => 'page',
		'post_status'  => 'publish',
		'post_title'   => 'Book',
		'post_name'    => 'book',
		'post_content' => '[solo-booking]',
	]
);
Option::set( OptionName::BOOKING_PAGE, (string) $page );

Option::written();
app( SlotService::class )->flushCache();
echo "reset: fixture (booking page #{$page})\n";
