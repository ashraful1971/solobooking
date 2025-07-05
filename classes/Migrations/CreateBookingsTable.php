<?php

namespace Techimium\SoloBooking\Migrations;

/**
 * Class CreateBookingsTable
 * 
 * @since 3.0.0
 */
class CreateBookingsTable extends BaseMigration
{
    /**
     * The unprefixed name of the database table.
     *
     * @var string
     */
    protected $table_name = 'bookings';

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
            `booking_type_id` bigint NOT NULL,
            `payment_id` bigint NOT NULL,
            `name` varchar(255) NOT NULL,
            `phone` varchar(255) NOT NULL,
            `email` varchar(255) NOT NULL,
            `description` text NOT NULL,
            `amount` decimal(10, 2) DEFAULT 0,
            `paid_amount` decimal(10, 2) DEFAULT 0,
            `date` date DEFAULT CURRENT_DATE,
            `start_time` time NOT NULL,
            `end_time` time NOT NULL,
            `status` enum('pending', 'approved', 'cancelled') NOT NULL,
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
