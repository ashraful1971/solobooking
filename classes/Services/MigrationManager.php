<?php

namespace Techimium\SoloBooking\Services;

use Exception;

class MigrationManager
{
    public static function up()
    {
        self::addBookingTypesTable();
        self::addBookingsTable();
        self::addPaymentsTable();
        self::addOptionsTable();
    }

    public static function down()
    {
        self::dropTable('sb_booking_types');
        self::dropTable('sb_bookings');
        self::dropTable('sb_payments');
        self::dropTable('sb_options');
    }
    
    private static function dropTable($table_name)
    {
        global $wpdb;

        $table_name = $wpdb->prefix . $table_name;

        $sql = "DROP TABLE IF EXISTS $table_name;";
        $wpdb->query($sql);
    }

    private static function addBookingTypesTable()
    {
        global $wpdb;
        $charset_collate = $wpdb->get_charset_collate();
        $table_name = $wpdb->prefix . 'sb_booking_types';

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

        self::addTable($table_name, $sql);
    }

    private static function addBookingsTable()
    {
        global $wpdb;
        $charset_collate = $wpdb->get_charset_collate();
        $table_name = $wpdb->prefix . 'sb_bookings';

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

        self::addTable($table_name, $sql);
    }

    private static function addPaymentsTable()
    {
        global $wpdb;
        $charset_collate = $wpdb->get_charset_collate();
        $table_name = $wpdb->prefix . 'sb_payments';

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

        self::addTable($table_name, $sql);
    }

    private static function addOptionsTable()
    {
        global $wpdb;
        $charset_collate = $wpdb->get_charset_collate();
        $table_name = $wpdb->prefix . 'sb_options';

        $sql = "CREATE TABLE $table_name (
            `id` bigint NOT NULL AUTO_INCREMENT,
            `key` varchar(50) NOT NULL,
            `value` text,
            `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
            `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY  (`id`)
        ) $charset_collate;";

        self::addTable($table_name, $sql);
    }

    private static function addTable($table_name, $sql)
    {
        global $wpdb;

        if ($wpdb->get_var("SHOW TABLES LIKE '$table_name'") != $table_name) {
            require_once ABSPATH . 'wp-admin/includes/upgrade.php';
            dbDelta($sql);
        }
    }
}
