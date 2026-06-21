<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Migrations;

defined( 'ABSPATH' ) || exit;

/**
 * Convert every money column from decimal(10,2) dollars to BIGINT integer cents
 * (minor units), so amounts are exact and match how Stripe represents them.
 * For percentage deposits, deposit_amount stays a whole percent (0-100), so only
 * fixed deposits are scaled. Guarded by column-type checks to be re-run safe.
 */
class ConvertMoneyToCents extends BaseMigration {

	protected string $table_name = 'sb_bookings';

	public function up(): void {
		global $wpdb;

		$types    = $wpdb->prefix . 'sb_booking_types';
		$bookings = $wpdb->prefix . 'sb_bookings';
		$payments = $wpdb->prefix . 'sb_payments';

		// phpcs:disable WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- internal table names
		if ( $this->columnType( $types, 'price' ) === 'decimal' ) {
			$wpdb->query( "UPDATE `$types` SET `price` = ROUND(`price` * 100)" );
			$wpdb->query( "UPDATE `$types` SET `deposit_amount` = ROUND(`deposit_amount` * 100) WHERE `deposit_type` = 'fixed'" );
			$wpdb->query( "ALTER TABLE `$types` MODIFY `price` bigint NOT NULL DEFAULT 0" );
			$wpdb->query( "ALTER TABLE `$types` MODIFY `deposit_amount` bigint NOT NULL DEFAULT 0" );
		}

		if ( $this->columnType( $bookings, 'amount' ) === 'decimal' ) {
			$wpdb->query( "UPDATE `$bookings` SET `amount` = ROUND(`amount` * 100), `paid_amount` = ROUND(`paid_amount` * 100)" );
			$wpdb->query( "ALTER TABLE `$bookings` MODIFY `amount` bigint NOT NULL DEFAULT 0" );
			$wpdb->query( "ALTER TABLE `$bookings` MODIFY `paid_amount` bigint NOT NULL DEFAULT 0" );
		}

		if ( $this->columnType( $payments, 'amount' ) === 'decimal' ) {
			$wpdb->query( "UPDATE `$payments` SET `amount` = ROUND(`amount` * 100)" );
			$wpdb->query( "ALTER TABLE `$payments` MODIFY `amount` bigint NOT NULL DEFAULT 0" );
		}
		// phpcs:enable WordPress.DB.PreparedSQL.InterpolatedNotPrepared
	}

	public function down(): void {
		global $wpdb;

		$types    = $wpdb->prefix . 'sb_booking_types';
		$bookings = $wpdb->prefix . 'sb_bookings';
		$payments = $wpdb->prefix . 'sb_payments';

		// phpcs:disable WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- internal table names
		if ( $this->columnType( $types, 'price' ) === 'bigint' ) {
			$wpdb->query( "ALTER TABLE `$types` MODIFY `price` decimal(10,2) NOT NULL DEFAULT 0.00" );
			$wpdb->query( "ALTER TABLE `$types` MODIFY `deposit_amount` decimal(10,2) NOT NULL DEFAULT 0.00" );
			$wpdb->query( "UPDATE `$types` SET `price` = `price` / 100" );
			$wpdb->query( "UPDATE `$types` SET `deposit_amount` = `deposit_amount` / 100 WHERE `deposit_type` = 'fixed'" );
		}

		if ( $this->columnType( $bookings, 'amount' ) === 'bigint' ) {
			$wpdb->query( "ALTER TABLE `$bookings` MODIFY `amount` decimal(10,2) NOT NULL DEFAULT 0.00" );
			$wpdb->query( "ALTER TABLE `$bookings` MODIFY `paid_amount` decimal(10,2) NOT NULL DEFAULT 0.00" );
			$wpdb->query( "UPDATE `$bookings` SET `amount` = `amount` / 100, `paid_amount` = `paid_amount` / 100" );
		}

		if ( $this->columnType( $payments, 'amount' ) === 'bigint' ) {
			$wpdb->query( "ALTER TABLE `$payments` MODIFY `amount` decimal(10,2) NOT NULL DEFAULT 0.00" );
			$wpdb->query( "UPDATE `$payments` SET `amount` = `amount` / 100" );
		}
		// phpcs:enable WordPress.DB.PreparedSQL.InterpolatedNotPrepared
	}

	private function columnType( string $table, string $column ): string {
		global $wpdb;

		return (string) $wpdb->get_var(
			$wpdb->prepare(
				'SELECT DATA_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s AND COLUMN_NAME = %s',
				$wpdb->dbname,
				$table,
				$column
			)
		);
	}
}
