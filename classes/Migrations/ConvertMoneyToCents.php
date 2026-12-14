<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Migrations;

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.DirectDatabaseQuery.SchemaChange -- schema migrations run DDL directly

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

		if ( $this->columnType( $types, 'price' ) === 'decimal' ) {
			$wpdb->query( $wpdb->prepare( 'UPDATE %i SET `price` = ROUND(`price` * 100)', $types ) );
			$wpdb->query( $wpdb->prepare( "UPDATE %i SET `deposit_amount` = ROUND(`deposit_amount` * 100) WHERE `deposit_type` = 'fixed'", $types ) );
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i MODIFY `price` bigint NOT NULL DEFAULT 0', $types ) );
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i MODIFY `deposit_amount` bigint NOT NULL DEFAULT 0', $types ) );
		}

		if ( $this->columnType( $bookings, 'amount' ) === 'decimal' ) {
			$wpdb->query( $wpdb->prepare( 'UPDATE %i SET `amount` = ROUND(`amount` * 100), `paid_amount` = ROUND(`paid_amount` * 100)', $bookings ) );
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i MODIFY `amount` bigint NOT NULL DEFAULT 0', $bookings ) );
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i MODIFY `paid_amount` bigint NOT NULL DEFAULT 0', $bookings ) );
		}

		if ( $this->columnType( $payments, 'amount' ) === 'decimal' ) {
			$wpdb->query( $wpdb->prepare( 'UPDATE %i SET `amount` = ROUND(`amount` * 100)', $payments ) );
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i MODIFY `amount` bigint NOT NULL DEFAULT 0', $payments ) );
		}
	}

	public function down(): void {
		global $wpdb;

		$types    = $wpdb->prefix . 'sb_booking_types';
		$bookings = $wpdb->prefix . 'sb_bookings';
		$payments = $wpdb->prefix . 'sb_payments';

		if ( $this->columnType( $types, 'price' ) === 'bigint' ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i MODIFY `price` decimal(10,2) NOT NULL DEFAULT 0.00', $types ) );
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i MODIFY `deposit_amount` decimal(10,2) NOT NULL DEFAULT 0.00', $types ) );
			$wpdb->query( $wpdb->prepare( 'UPDATE %i SET `price` = `price` / 100', $types ) );
			$wpdb->query( $wpdb->prepare( "UPDATE %i SET `deposit_amount` = `deposit_amount` / 100 WHERE `deposit_type` = 'fixed'", $types ) );
		}

		if ( $this->columnType( $bookings, 'amount' ) === 'bigint' ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i MODIFY `amount` decimal(10,2) NOT NULL DEFAULT 0.00', $bookings ) );
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i MODIFY `paid_amount` decimal(10,2) NOT NULL DEFAULT 0.00', $bookings ) );
			$wpdb->query( $wpdb->prepare( 'UPDATE %i SET `amount` = `amount` / 100, `paid_amount` = `paid_amount` / 100', $bookings ) );
		}

		if ( $this->columnType( $payments, 'amount' ) === 'bigint' ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i MODIFY `amount` decimal(10,2) NOT NULL DEFAULT 0.00', $payments ) );
			$wpdb->query( $wpdb->prepare( 'UPDATE %i SET `amount` = `amount` / 100', $payments ) );
		}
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
