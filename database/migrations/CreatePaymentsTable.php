<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\Migration;

/**
 * The table of payments.
 *
 * @since 1.0.0
 */
class CreatePaymentsTable extends Migration {

	/**
	 * Table without the WordPress prefix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected string $tableName = 'sb_payments';

	/**
	 * Create or change the table.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function up(): void {
		global $wpdb;

		$charsetCollate = $wpdb->get_charset_collate();
		$tableName      = $this->getTableName();

		// transaction_id is nullable — cash payments have no gateway transaction.
		$sql = "CREATE TABLE $tableName (
            `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
            `amount` bigint NOT NULL DEFAULT 0,
            `method` varchar(50) NOT NULL,
            `transaction_id` varchar(255) DEFAULT NULL,
            `status` enum('pending','completed','rejected','refunded') NOT NULL DEFAULT 'pending',
            `data` json,
            `paid_at` datetime DEFAULT NULL,
            `refunded_amount` bigint NOT NULL DEFAULT 0,
            `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (`id`),
            KEY `idx_status` (`status`),
            KEY `idx_paid_at` (`paid_at`),
            UNIQUE KEY `uq_transaction_id` (`transaction_id`)
        ) ENGINE=InnoDB $charsetCollate;";

		$this->addTable( $sql );
	}

	/**
	 * Drop the table.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function down(): void {
		$this->dropTable( $this->getTableName() );
	}
}
