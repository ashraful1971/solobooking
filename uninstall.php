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

wp_clear_scheduled_hook( 'solo_booking_expire_pending' );
wp_clear_scheduled_hook( 'solo_booking_send_reminders' );
