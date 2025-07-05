<?php

namespace Techimium\SoloBooking\Migrations;

/**
 * Class CreateOptionsTable
 * 
 * @since 3.0.0
 */
class CreateOptionsTable extends BaseMigration
{
    /**
     * The unprefixed name of the database table.
     *
     * @var string
     */
    protected $table_name = 'options';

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
            `name` varchar(50) NOT NULL,
            `value` text,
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
