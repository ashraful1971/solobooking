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

// Foreign keys point bookings -> payments / booking types, so bookings go first.
$sb_tables = array( 'sb_bookings', 'sb_payments', 'sb_booking_types', 'sb_options', 'sb_schedule_exceptions' );
foreach ( $sb_tables as $sb_table ) {
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- no table-drop API
	$wpdb->query( "DROP TABLE IF EXISTS `{$wpdb->prefix}{$sb_table}`" );
}

delete_option( 'sb_db_version' );
delete_option( 'sb_slots_version' );
delete_option( 'solo_booking_log_suffix' );

// Slot-cache and rate-limit transients (sb_*) have no API for deletion by prefix.
$sb_transient_sql = "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s";
// phpcs:ignore WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.NotPrepared -- core table name, prepared below
$wpdb->query(
	$wpdb->prepare(
		$sb_transient_sql, // phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared
		$wpdb->esc_like( '_transient_sb_' ) . '%',
		$wpdb->esc_like( '_transient_timeout_sb_' ) . '%'
	)
);

// Only the plugin's own log directory (see Core\Log): its flat files, then the directory itself.
$sb_log_dir = trailingslashit( wp_upload_dir()['basedir'] ) . 'solo-booking';
if ( is_dir( $sb_log_dir ) && ! is_link( $sb_log_dir ) ) {
	foreach ( (array) scandir( $sb_log_dir ) as $sb_log_file ) {
		if ( is_file( $sb_log_dir . '/' . $sb_log_file ) ) {
			wp_delete_file( $sb_log_dir . '/' . $sb_log_file );
		}
	}
	@rmdir( $sb_log_dir ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_rmdir,WordPress.PHP.NoSilencedErrors.Discouraged -- leaves the directory if something unexpected remains in it
}

wp_clear_scheduled_hook( 'solo_booking_expire_pending' );
wp_clear_scheduled_hook( 'solo_booking_send_reminders' );
