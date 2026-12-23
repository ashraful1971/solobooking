<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\Migration;

class CreateOptionsTable extends Migration {

	protected string $tableName = 'sb_options';

	public function up(): void {
		global $wpdb;

		$charsetCollate = $wpdb->get_charset_collate();
		$tableName      = $this->getTableName();

		$sql = "CREATE TABLE $tableName (
            `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
            `name` varchar(191) NOT NULL,
            `value` longtext,
            `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (`id`),
            UNIQUE KEY `uq_name` (`name`)
        ) ENGINE=InnoDB $charsetCollate;";

		$this->addTable( $sql );
	}

	public function down(): void {
		$this->dropTable( $this->getTableName() );
	}
}
