<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Migrations;

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.DirectDatabaseQuery.SchemaChange -- schema migrations run DDL directly

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\Enums\PaymentStatus;

/**
 * When money was received (`paid_at`, UTC) and how much was refunded (`refunded_amount`, minor
 * units) as real columns, back-filled from the legacy `data` JSON. Every statement is guarded so
 * re-running it on each upgrade changes nothing.
 */
class AddPaymentReceiptColumns extends BaseMigration {

	protected string $table_name = 'sb_payments';

	public function up(): void {
		global $wpdb;

		$table = $this->get_table_name();

		if ( ! $this->column_exists( $table, 'paid_at' ) ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i ADD COLUMN paid_at datetime DEFAULT NULL', $table ) );
		}

		if ( ! $this->column_exists( $table, 'refunded_amount' ) ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i ADD COLUMN refunded_amount bigint NOT NULL DEFAULT 0', $table ) );
		}

		if ( ! $this->index_exists( $table, 'idx_paid_at' ) ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i ADD KEY idx_paid_at (paid_at)', $table ) );
		}

		$wpdb->query(
			$wpdb->prepare(
				"UPDATE %i SET paid_at = JSON_UNQUOTE(JSON_EXTRACT(data, '$.paid_at')), updated_at = updated_at
				WHERE paid_at IS NULL AND JSON_VALID(data) AND JSON_EXTRACT(data, '$.paid_at') IS NOT NULL
				AND JSON_UNQUOTE(JSON_EXTRACT(data, '$.paid_at')) REGEXP '^[0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2}$'",
				$table
			)
		);

		// Legacy completions without a recorded time: the dashboard used the last update.
		$wpdb->query(
			$wpdb->prepare(
				'UPDATE %i SET paid_at = updated_at, updated_at = updated_at WHERE paid_at IS NULL AND status IN (%s, %s)',
				$table,
				PaymentStatus::COMPLETED,
				PaymentStatus::REFUNDED
			)
		);

		$wpdb->query(
			$wpdb->prepare(
				"UPDATE %i SET refunded_amount = CAST(JSON_EXTRACT(data, '$.amount_refunded') AS UNSIGNED), updated_at = updated_at
				WHERE refunded_amount = 0 AND JSON_VALID(data) AND CAST(JSON_EXTRACT(data, '$.amount_refunded') AS UNSIGNED) > 0",
				$table
			)
		);

		$wpdb->query(
			$wpdb->prepare(
				'UPDATE %i SET refunded_amount = amount, updated_at = updated_at WHERE status = %s AND refunded_amount <> amount',
				$table,
				PaymentStatus::REFUNDED
			)
		);

		// bookings.paid_amount is net of refunds (0 after a full refund).
		$wpdb->query(
			$wpdb->prepare(
				'UPDATE %i b JOIN %i p ON b.payment_id = p.id
				SET b.paid_amount = IF(p.status = %s, 0, GREATEST(0, p.amount - p.refunded_amount)), b.updated_at = b.updated_at
				WHERE p.status IN (%s, %s) AND p.refunded_amount > 0',
				Booking::tableName(),
				$table,
				PaymentStatus::REFUNDED,
				PaymentStatus::COMPLETED,
				PaymentStatus::REFUNDED
			)
		);
	}

	public function down(): void {
		global $wpdb;

		$table = $this->get_table_name();

		if ( $this->column_exists( $table, 'paid_at' ) ) {
			$wpdb->query(
				$wpdb->prepare(
					"UPDATE %i SET data = JSON_SET(IF(JSON_VALID(data), data, JSON_OBJECT()), '$.paid_at', DATE_FORMAT(paid_at, '%%Y-%%m-%%d %%H:%%i:%%s')), updated_at = updated_at WHERE paid_at IS NOT NULL",
					$table
				)
			);
		}

		if ( $this->column_exists( $table, 'refunded_amount' ) ) {
			$wpdb->query(
				$wpdb->prepare(
					"UPDATE %i SET data = JSON_SET(IF(JSON_VALID(data), data, JSON_OBJECT()), '$.amount_refunded', refunded_amount), updated_at = updated_at WHERE refunded_amount > 0 AND status = %s",
					$table,
					PaymentStatus::COMPLETED
				)
			);
		}

		if ( $this->index_exists( $table, 'idx_paid_at' ) ) {
			$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i DROP INDEX idx_paid_at', $table ) );
		}

		foreach ( array( 'paid_at', 'refunded_amount' ) as $column ) {
			if ( $this->column_exists( $table, $column ) ) {
				$wpdb->query( $wpdb->prepare( 'ALTER TABLE %i DROP COLUMN %i', $table, $column ) );
			}
		}
	}

	private function column_exists( string $table, string $column ): bool {
		global $wpdb;

		return null !== $wpdb->get_var(
			$wpdb->prepare(
				'SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s AND COLUMN_NAME = %s',
				$wpdb->dbname,
				$table,
				$column
			)
		);
	}

	private function index_exists( string $table, string $index ): bool {
		global $wpdb;

		return null !== $wpdb->get_var(
			$wpdb->prepare(
				'SELECT INDEX_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s AND INDEX_NAME = %s LIMIT 1',
				$wpdb->dbname,
				$table,
				$index
			)
		);
	}
}
