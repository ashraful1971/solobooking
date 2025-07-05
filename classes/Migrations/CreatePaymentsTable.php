<?php

namespace Techimium\SoloBooking\Migrations;

/**
 * Class CreatePaymentsTable
 * 
 * @since 3.0.0
 */
class CreatePaymentsTable extends BaseMigration
{
    /**
     * The unprefixed name of the database table.
     *
     * @var string
     */
    protected $table_name = 'payments';

    /**
     * Run the migration.
     *
     * @return void
     */
    public function up()
    {
        global $wpdb;

        $charset_collate = $wpdb->get_charset_collate();
        $table_name = $this->get_table_name();

        $sql = "CREATE TABLE $table_name (
            `id` bigint NOT NULL AUTO_INCREMENT,
            `amount` decimal(10, 2) DEFAULT 0,
            `method` varchar(50) NOT NULL,
            `transaction_id` varchar(255) NOT NULL,
            `status` enum('pending', 'completed', 'rejected') NOT NULL,
            `data` json NOT NULL,
            `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
            `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (`id`)
        ) $charset_collate;";

        $this->add_table($sql);
    }

    /**
     * Reverse the migration.
     *
     * @return void
     */
    public function down()
    {
        // $this->drop_table($this->get_table_name());
    }
}
