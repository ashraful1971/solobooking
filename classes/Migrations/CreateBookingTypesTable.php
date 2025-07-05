<?php

namespace Techimium\SoloBooking\Migrations;

/**
 * Class CreateBookingTypesTable
 * 
 * @since 3.0.0
 */
class CreateBookingTypesTable extends BaseMigration
{
    /**
     * The unprefixed name of the database table.
     *
     * @var string
     */
    protected $table_name = 'booking_types';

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
            `name` varchar(255) NOT NULL,
            `description` text NOT NULL,
            `price` decimal(10, 2) NOT NULL,
            `duration` int NOT NULL,
            `deposit_type` enum('fixed', 'percent') NOT NULL,
            `deposit_amount` decimal(10, 2) NOT NULL,
            `buffer_time` int DEFAULT 0,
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
