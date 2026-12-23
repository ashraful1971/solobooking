<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\Migration;

class CreateOptionsTable extends Migration {

	protected string $table_name = 'sb_options';

	public function up(): void {
		global $wpdb;

		$charset_collate = $wpdb->get_charset_collate();
		$table_name      = $this->get_table_name();

		$sql = "CREATE TABLE $table_name (
            `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
            `name` varchar(191) NOT NULL,
            `value` longtext,
            `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (`id`),
            UNIQUE KEY `uq_name` (`name`)
        ) ENGINE=InnoDB $charset_collate;";

		$this->add_table( $sql );
	}

	public function down(): void {
		$this->drop_table( $this->get_table_name() );
	}
}
