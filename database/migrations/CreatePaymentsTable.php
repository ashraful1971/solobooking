<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\Migration;

class CreatePaymentsTable extends Migration {

	protected string $table_name = 'sb_payments';

	public function up(): void {
		global $wpdb;

		$charset_collate = $wpdb->get_charset_collate();
		$table_name      = $this->get_table_name();

		// transaction_id is nullable — cash payments have no gateway transaction.
		$sql = "CREATE TABLE $table_name (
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
        ) ENGINE=InnoDB $charset_collate;";

		$this->add_table( $sql );
	}

	public function down(): void {
		$this->drop_table( $this->get_table_name() );
	}
}
