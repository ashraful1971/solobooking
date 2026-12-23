<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use RuntimeException;
use Techimium\SoloBooking\Core\Database\Schema\Blueprint;
use Techimium\SoloBooking\Core\Database\Schema\Schema;

// phpcs:disable WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- inspects the schema directly.

/** Tables made and changed through Schema and Blueprint. */
class SchemaBuilderTest extends IntegrationTestCase {

	/** Directory of the log. */
	private string $logs;

	public function set_up() {
		parent::set_up();

		// The test case turns CREATE/DROP TABLE into temporary tables, which cannot have foreign keys.
		remove_filter( 'query', [ $this, '_create_temporary_tables' ] );
		remove_filter( 'query', [ $this, '_drop_temporary_tables' ] );

		$this->logs = get_temp_dir() . 'sb-schema-test';
		add_filter(
			'upload_dir',
			function ( array $dirs ): array {
				$dirs['basedir'] = $this->logs;
				return $dirs;
			}
		);
		$this->clean();
	}

	public function tear_down() {
		$this->clean();
		parent::tear_down();
	}

	private function clean(): void {
		global $wpdb;

		foreach ( [ $wpdb->prefix, 'other_' ] as $prefix ) {
			$wpdb->query( "DROP TABLE IF EXISTS {$prefix}sb_test_child" );
			$wpdb->query( "DROP TABLE IF EXISTS {$prefix}sb_test_parent" );
		}
		foreach ( (array) glob( $this->logs . '/solo-booking/*' ) as $file ) {
			wp_delete_file( $file );
		}
	}

	private function log(): string {
		return implode( '', array_map( 'file_get_contents', (array) glob( $this->logs . '/solo-booking/error-*.log' ) ) );
	}

	private function createTables(): void {
		Schema::create(
			'sb_test_parent',
			static function ( Blueprint $table ): void {
				$table->id();
			}
		);
		Schema::create(
			'sb_test_child',
			static function ( Blueprint $table ): void {
				$table->id();
				$table->foreignId( 'parent_id' )->constrained( 'sb_test_parent' );
				$table->string( 'name' )->default( "it's 100%" );
				$table->string( 'code', 50 )->nullable()->unique();
				$table->unsignedInteger( 'position' )->default( 7 );
				$table->boolean( 'active' )->default( true );
				$table->longText( 'data' )->nullable();
				$table->timestamps();
				$table->index( 'name', 191 );
				$table->index( [ 'active', 'position' ] );
			}
		);
	}

	private function schema( string $table = 'sb_test_child' ): string {
		global $wpdb;

		// MySQL 8 and MariaDB differ in how they print the same column.
		return (string) preg_replace( [ '/\((?:10|11|20)\)/', "/DEFAULT '(\d+)'/" ], [ '', 'DEFAULT $1' ], (string) $wpdb->get_var( "SHOW CREATE TABLE {$wpdb->prefix}{$table}", 1 ) );
	}

	private function row(): object {
		global $wpdb;

		return $wpdb->get_row( "SELECT * FROM {$wpdb->prefix}sb_test_child" );
	}

	public function test_a_table_is_created_as_described(): void {
		global $wpdb;

		$this->createTables();

		$sql = $this->schema();
		foreach (
			[
				'`id` bigint unsigned NOT NULL AUTO_INCREMENT',
				'`parent_id` bigint unsigned NOT NULL',
				'`name` varchar(255)',
				'`position` int unsigned NOT NULL DEFAULT 7',
				'`active` tinyint(1) NOT NULL DEFAULT 1',
				'PRIMARY KEY (`id`)',
				'UNIQUE KEY `uq_code` (`code`)',
				'KEY `idx_name` (`name`(191))',
				'KEY `idx_active_position` (`active`,`position`)',
				'KEY `idx_parent_id` (`parent_id`)',
				"CONSTRAINT `{$wpdb->prefix}sb_test_child_parent_id_fk` FOREIGN KEY (`parent_id`)",
				'ENGINE=InnoDB',
			] as $part
		) {
			$this->assertStringContainsString( $part, $sql );
		}

		$wpdb->insert( $wpdb->prefix . 'sb_test_parent', [ 'id' => 1 ] );
		$wpdb->insert( $wpdb->prefix . 'sb_test_child', [ 'parent_id' => 1 ] );
		$row = $this->row();
		$this->assertSame( "it's 100%", $row->name );
		$this->assertNull( $row->code );
		$this->assertNull( $row->data );
		$this->assertNotEmpty( $row->created_at );
	}

	public function test_creating_an_existing_table_only_adds_missing_foreign_keys(): void {
		global $wpdb;

		$this->createTables();
		$created = $this->schema();
		$wpdb->query( "ALTER TABLE {$wpdb->prefix}sb_test_child DROP FOREIGN KEY {$wpdb->prefix}sb_test_child_parent_id_fk" );
		$this->createTables();

		$this->assertSame( $created, $this->schema() );
	}

	public function test_a_table_can_be_changed_and_an_interrupted_change_repeated(): void {
		global $wpdb;

		$this->createTables();
		$wpdb->insert( $wpdb->prefix . 'sb_test_parent', [ 'id' => 1 ] );
		$wpdb->insert(
			$wpdb->prefix . 'sb_test_child',
			[
				'parent_id' => 1,
				'position'  => 42,
			]
		);

		$change = static function ( Blueprint $table ): void {
			$table->dropForeign( 'parent_id' );
			$table->dropIndex( [ 'active', 'position' ] );
			$table->dropUnique( 'code' );
			$table->dropColumn( [ 'data', 'active' ] );
			$table->renameColumn( 'position', 'rank' );
			$table->string( 'code', 80 )->nullable()->change();
			$table->string( 'colour', 16 )->nullable()->index();
		};
		Schema::table( 'sb_test_child', $change );
		$changed = $this->schema();
		Schema::table( 'sb_test_child', $change );

		$this->assertSame( $changed, $this->schema() );
		foreach ( [ 'CONSTRAINT', '`idx_active_position`', '`uq_code`', '`data`', '`active`', '`position`' ] as $gone ) {
			$this->assertStringNotContainsString( $gone, $changed );
		}
		foreach ( [ '`rank` int unsigned NOT NULL DEFAULT 7', '`code` varchar(80)', '`colour` varchar(16)', '`idx_colour`' ] as $part ) {
			$this->assertStringContainsString( $part, $changed );
		}
		$this->assertSame( '42', $this->row()->rank );
	}

	public function test_a_refused_change_throws(): void {
		global $wpdb;

		$this->createTables();
		$wpdb->suppress_errors();

		$this->expectException( RuntimeException::class );
		Schema::table(
			'sb_test_child',
			static function ( Blueprint $table ): void {
				$table->index( 'missing' );
			}
		);
	}

	public function test_a_refused_foreign_key_is_logged_and_the_table_stays(): void {
		Schema::create(
			'sb_test_child',
			static function ( Blueprint $table ): void {
				$table->id();
				$table->foreignId( 'parent_id' )->constrained( 'sb_test_missing' );
			}
		);

		$this->assertTrue( Schema::hasTable( 'sb_test_child' ) );
		$this->assertStringContainsString( 'sb_test_child.parent_id could not be added', $this->log() );
	}

	public function test_two_sites_in_one_database_both_get_their_keys(): void {
		global $wpdb;

		$this->createTables();
		$prefix = $wpdb->prefix;
		try {
			$wpdb->prefix = 'other_';
			$this->createTables();
			$this->assertStringContainsString( 'CONSTRAINT `other_sb_test_child_parent_id_fk`', $this->schema() );
		} finally {
			$wpdb->prefix = $prefix;
		}

		$this->assertStringContainsString( "CONSTRAINT `{$prefix}sb_test_child_parent_id_fk`", $this->schema() );
		$this->assertSame( '', $this->log() );
	}

	public function test_tables_and_columns_can_be_looked_up(): void {
		$this->createTables();

		$this->assertTrue( Schema::hasColumn( 'sb_test_child', 'name' ) );
		$this->assertFalse( Schema::hasColumn( 'sb_test_child', 'nam_' ) );
		Schema::dropIfExists( 'sb_test_child' );
		$this->assertFalse( Schema::hasTable( 'sb_test_child' ) );
	}
}
