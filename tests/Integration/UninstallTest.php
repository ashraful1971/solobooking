<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Models\Option;
use function Techimium\SoloBooking\app;

class UninstallTest extends IntegrationTestCase {

	private const CRON_HOOK = 'solo_booking_expire_pending';

	public function set_up() {
		parent::set_up();

		// The suite turns CREATE/DROP TABLE into temporary-table statements, which cannot
		// carry the foreign keys; this test needs the real tables.
		remove_filter( 'query', [ $this, '_create_temporary_tables' ] );
		remove_filter( 'query', [ $this, '_drop_temporary_tables' ] );
	}

	public function tear_down() {
		// Put back what the test uninstalled so the rest of the suite has its tables.
		app()->activate();
		Option::written();

		parent::tear_down();
	}

	private function pluginTables(): array {
		global $wpdb;

		return $wpdb->get_col( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( $wpdb->prefix . 'sb_' ) . '%' ) );
	}

	private function runUninstall(): void {
		if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
			define( 'WP_UNINSTALL_PLUGIN', 'solo-booking/solo-booking.php' );
		}

		include dirname( __DIR__, 2 ) . '/uninstall.php';

		// Uninstall ends the request; here the in-process caches would still serve deleted rows.
		wp_cache_flush();
	}

	public function test_uninstall_removes_every_table_option_transient_and_cron_event(): void {
		global $wpdb;

		app()->activate();
		wp_schedule_event( time(), 'hourly', self::CRON_HOOK );
		wp_schedule_event( time(), 'hourly', 'solo_booking_send_reminders' );
		set_transient( 'sb_slots_test', [ 1 ], HOUR_IN_SECONDS );
		set_transient( 'sb_rate_test', 1, HOUR_IN_SECONDS );
		set_transient( 'sb_stripe_check_1', 1, MINUTE_IN_SECONDS );
		foreach ( [ 'sb_rate_types_', 'sb_rate_cancel_', 'sb_rate_manage_', 'sb_rate_nonce_' ] as $prefix ) {
			set_transient( $prefix . md5( '127.0.0.1' ), 1, HOUR_IN_SECONDS );
		}
		Option::set( 'form_design', 'bloom' );
		$this->createBookingType();
		set_transient( 'unrelated_transient', 1, HOUR_IN_SECONDS );
		update_option( 'sb_slots_version', 123 );
		update_option( 'solo_booking_log_suffix', 'abc' );

		$this->assertCount( 5, $this->pluginTables() );
		$this->assertNotFalse( wp_next_scheduled( self::CRON_HOOK ) );

		$this->runUninstall();

		$this->assertSame( [], $this->pluginTables() );
		$this->assertFalse( get_option( 'sb_db_version' ) );
		$this->assertFalse( get_option( 'sb_migrations' ) );
		$this->assertFalse( get_option( 'sb_slots_version' ) );
		$this->assertFalse( get_option( 'solo_booking_log_suffix' ) );
		$this->assertFalse( get_transient( 'sb_slots_test' ) );
		$this->assertFalse( get_transient( 'sb_rate_test' ) );
		$this->assertFalse( get_transient( 'sb_stripe_check_1' ) );
		$this->assertSame( 1, (int) get_transient( 'unrelated_transient' ) );
		$this->assertFalse( wp_next_scheduled( self::CRON_HOOK ) );
		$this->assertFalse( wp_next_scheduled( 'solo_booking_send_reminders' ) );
		$this->assertSame( 0, (int) $wpdb->get_var( "SELECT COUNT(*) FROM {$wpdb->options} WHERE option_name LIKE '\\_transient\\_%sb\\_%'" ) );
		$this->assertSame( [], $wpdb->get_col( "SELECT option_name FROM {$wpdb->options} WHERE option_name LIKE 'sb\\_%' OR option_name LIKE '%solo\\_booking%' OR option_name LIKE '\\_transient%sb\\_%'" ) );
	}

	public function test_uninstall_removes_every_users_layout_preferences(): void {
		$first  = self::factory()->user->create( [ 'role' => 'administrator' ] );
		$second = self::factory()->user->create( [ 'role' => 'administrator' ] );
		update_user_meta( $first, 'sb_layout_preferences', [ 'coastal' => false ] );
		update_user_meta( $second, 'sb_layout_preferences', [ 'reduce_motion' => true ] );
		update_user_meta( $first, 'unrelated_meta', 'keep' );

		$this->runUninstall();

		$this->assertSame( '', get_user_meta( $first, 'sb_layout_preferences', true ) );
		$this->assertSame( '', get_user_meta( $second, 'sb_layout_preferences', true ) );
		$this->assertSame( 'keep', get_user_meta( $first, 'unrelated_meta', true ) );
	}

	public function test_uninstall_is_harmless_when_nothing_is_installed(): void {
		$this->runUninstall();
		$this->runUninstall();

		$this->assertSame( [], $this->pluginTables() );
	}

	public function test_uninstall_removes_only_the_plugin_log_directory(): void {
		$uploads = wp_upload_dir()['basedir'];
		$logs    = $uploads . '/solo-booking';
		$other   = $uploads . '/other-plugin';
		wp_mkdir_p( $logs );
		wp_mkdir_p( $other );
		file_put_contents( $logs . '/index.php', '<?php' );
		file_put_contents( $logs . '/.htaccess', 'Require all denied' );
		file_put_contents( $logs . '/debug-abc.log', 'x' );
		file_put_contents( $other . '/keep.txt', 'x' );

		$this->runUninstall();

		$this->assertDirectoryDoesNotExist( $logs );
		$this->assertFileExists( $other . '/keep.txt' );
		unlink( $other . '/keep.txt' );
		rmdir( $other );
	}
}
