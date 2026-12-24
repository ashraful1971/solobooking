<?php
/**
 * Runs when the plugin is deleted from the Plugins screen. Standalone on purpose:
 * it removes the plugin's data without booting the plugin or loading its autoloader.
 */

declare(strict_types=1);

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

global $wpdb;

// Every table goes, so the foreign keys between them must not stop one.
$wpdb->query( 'SET FOREIGN_KEY_CHECKS = 0' ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
$solo_booking_tables = [ 'sb_payments', 'sb_bookings', 'sb_booking_types', 'sb_options', 'sb_schedule_exceptions' ];
foreach ( $solo_booking_tables as $solo_booking_table ) {
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery,PluginCheck.Security.DirectDB.UnescapedDBParameter,WordPress.DB.PreparedSQL.NotPrepared -- no table-drop API
	$wpdb->query( $wpdb->prepare( 'DROP TABLE IF EXISTS %i', $wpdb->prefix . $solo_booking_table ) );
}
$wpdb->query( 'SET FOREIGN_KEY_CHECKS = 1' ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery

delete_option( 'sb_db_version' );
delete_option( 'sb_migrations' );
delete_option( 'sb_slots_version' );
delete_option( 'solo_booking_log_suffix' );
delete_metadata( 'user', 0, 'sb_layout_preferences', '', true );

// Slot-cache and rate-limit transients (sb_*) have no API for deletion by prefix.
$solo_booking_transient_sql = "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s";
// phpcs:ignore WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.NotPrepared -- core table name, prepared below
$wpdb->query(
	$wpdb->prepare(
		$solo_booking_transient_sql, // phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared
		$wpdb->esc_like( '_transient_sb_' ) . '%',
		$wpdb->esc_like( '_transient_timeout_sb_' ) . '%'
	)
);

// Only the plugin's own log directory (see Core\Log): its flat files, then the directory itself.
$solo_booking_log_dir = trailingslashit( wp_upload_dir()['basedir'] ) . 'solo-booking';
if ( is_dir( $solo_booking_log_dir ) && ! is_link( $solo_booking_log_dir ) ) {
	foreach ( (array) scandir( $solo_booking_log_dir ) as $solo_booking_log_file ) {
		if ( is_file( $solo_booking_log_dir . '/' . $solo_booking_log_file ) ) {
			wp_delete_file( $solo_booking_log_dir . '/' . $solo_booking_log_file );
		}
	}
	@rmdir( $solo_booking_log_dir ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_rmdir,WordPress.PHP.NoSilencedErrors.Discouraged -- leaves the directory if something unexpected remains in it
}

wp_clear_scheduled_hook( 'solo_booking_expire_pending' );
wp_clear_scheduled_hook( 'solo_booking_send_reminders' );
