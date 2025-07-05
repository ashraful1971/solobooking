<?php

namespace Techimium\SoloBooking\Migrations;

use Techimium\SoloBooking\Core\Contracts\Migration;

/**
 * Class BaseMigration
 *
 * Provides base functionality for database migrations in the Crowdfunding plugin.
 * Implements common logic for creating and dropping database tables using WordPress dbDelta.
 */
abstract class BaseMigration implements Migration
{
    protected $table_name;

    /**
     * Create a new instance of the migration class.
     *
     * @return static A new instance of the called class.
     */
    public static function instance()
    {
        return new static();
    }

    /**
     * Create a new database table if it doesn't exist.
     *
     * Uses WordPress dbDelta to safely create the table.
     *
     * @param string $sql        The SQL statement to create the table.
     *
     * @return void
     */
    protected function add_table($sql)
    {
        global $wpdb;

        require_once ABSPATH . 'wp-admin/includes/upgrade.php';
        dbDelta($sql);
    }

    /**
     * Drop a database table if it exists.
     *
     * Prefixes the table name using $wpdb->prefix before executing.
     *
     * @param string $table_name The unprefixed name of the database table to drop.
     *
     * @return void
     */
    protected function drop_table($table_name)
    {
        global $wpdb;

        $sql = "DROP TABLE IF EXISTS $table_name;";
        $wpdb->query($sql);
    }

    /**
     * Get the table name with wpdb prefix.
     *
     * @return string
     */
    protected function get_table_name()
    {
        global $wpdb;
        $table_name = $wpdb->prefix . $this->table_name;

        return $table_name;
    }
}
