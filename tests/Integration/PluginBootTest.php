<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Models\Option;

class PluginBootTest extends IntegrationTestCase {

	public function test_migrations_created_the_plugin_tables(): void {
		global $wpdb;

		foreach ( array( 'sb_bookings', 'sb_payments', 'sb_booking_types', 'sb_options', 'sb_schedule_exceptions' ) as $table ) {
			$this->assertSame( $wpdb->prefix . $table, $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->prefix . $table ) ) );
		}
	}

	public function test_options_round_trip(): void {
		Option::query()->create(
			array(
				'name'  => 'currency',
				'value' => 'EUR',
			)
		);

		$this->assertSame( 'EUR', Option::get( 'currency' ) );
	}
}
