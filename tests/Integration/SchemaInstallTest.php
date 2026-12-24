<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use ReflectionProperty;
use RuntimeException;
use Techimium\SoloBooking\App\Hooks\Activation\SeedDefaultOptions;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\Database\Migration;
use Techimium\SoloBooking\Core\Database\Migrator;
use Techimium\SoloBooking\Core\Database\Schema\Schema;
use Techimium\SoloBooking\Core\Foundation\Application;
use function Techimium\SoloBooking\app;

// phpcs:disable WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.InterpolatedNotPrepared,Generic.Files.OneObjectStructurePerFile -- inspects the schema directly.

/** A migration that fails until it is told not to. */
class FailingMigration extends Migration {
	public static int $runs  = 0;
	public static bool $fail = true;

	public function up(): void {
		++self::$runs;
		if ( self::$fail ) {
			throw new RuntimeException( 'forced migration failure' );
		}
	}

	public function down(): void {}
}

/** Tables created from nothing by the first request, without activation. */
class SchemaInstallTest extends IntegrationTestCase {

	private const TABLES = [ 'sb_payments', 'sb_bookings', 'sb_booking_types', 'sb_options', 'sb_schedule_exceptions' ];

	/** @var string[] */
	private array $migrations;

	public function set_up() {
		parent::set_up();

		$property = new ReflectionProperty( Application::class, 'migrations' );
		$property->setAccessible( true );
		$this->migrations = $property->getValue( app() );

		// The test case turns CREATE/DROP TABLE into temporary tables, which cannot have foreign keys.
		remove_filter( 'query', [ $this, '_create_temporary_tables' ] );
		remove_filter( 'query', [ $this, '_drop_temporary_tables' ] );

		FailingMigration::$runs = 0;
		FailingMigration::$fail = true;

		$this->dropTables();
		delete_option( 'sb_db_version' );
		delete_option( Migrator::OPTION );
		wp_cache_flush();
		Option::written();
	}

	public function tear_down() {
		app()->withMigrations( $this->migrations );
		parent::tear_down();

		// DDL commits implicitly, so what was written here outlives the rollback.
		global $wpdb;
		$this->dropTables();
		delete_option( Migrator::OPTION );
		( new Migrator() )->run( array_map( static fn ( string $migration ) => new $migration(), $this->migrations ) );
		update_option( 'sb_db_version', SOLO_BOOKING_VERSION );
		$wpdb->query( 'COMMIT' );
		wp_cache_flush();
	}

	private function dropTables(): void {
		global $wpdb;

		foreach ( self::TABLES as $table ) {
			$wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}{$table}" );
		}
	}

	/** SHOW CREATE TABLE of every plugin table, keyed by table. */
	private function schema(): array {
		global $wpdb;

		$schema = [];
		foreach ( self::TABLES as $table ) {
			$schema[ $table ] = (string) $wpdb->get_var( "SHOW CREATE TABLE {$wpdb->prefix}{$table}", 1 );
		}

		return $schema;
	}

	public function test_the_first_request_creates_the_whole_schema(): void {
		app()->maybeUpgrade();

		$schema = $this->schema();
		foreach ( $schema as $sql ) {
			$this->assertStringContainsString( 'ENGINE=InnoDB', $sql );
		}
		foreach ( [ '`active`', '`tile_color`' ] as $part ) {
			$this->assertStringContainsString( $part, $schema['sb_booking_types'] );
		}
		foreach ( [ '`purpose`', '`currency`', '`paid_at`', '`refunded_amount`', '`idx_paid_at`', '_sb_payments_booking_id_fk`' ] as $part ) {
			$this->assertStringContainsString( $part, $schema['sb_payments'] );
		}
		foreach ( [ '`manage_seed`', '`reminder_sent_at`', '`idx_status_start_utc`', '`idx_status_end_utc`', '`idx_email` (`email`(191))', '_sb_bookings_booking_type_id_fk`', '`service_name`', '`currency`', '`source`', '`cancelled_at`', '`cancelled_by`' ] as $part ) {
			$this->assertStringContainsString( $part, $schema['sb_bookings'] );
		}
		$this->assertSame( SOLO_BOOKING_VERSION, get_option( 'sb_db_version' ) );
	}

	public function test_running_the_migrations_again_changes_nothing(): void {
		app()->maybeUpgrade();
		$first = $this->schema();

		// As on a site whose record of finished migrations was lost.
		delete_option( 'sb_db_version' );
		delete_option( Migrator::OPTION );
		app()->maybeUpgrade();

		$this->assertSame( $first, $this->schema() );
		$this->assertSame( SOLO_BOOKING_VERSION, get_option( 'sb_db_version' ) );
	}

	public function test_an_update_runs_only_the_new_migration(): void {
		app()->maybeUpgrade();
		$this->dropTables();

		FailingMigration::$fail = false;
		app()->withMigrations( array_merge( $this->migrations, [ FailingMigration::class ] ) );
		update_option( 'sb_db_version', '0.9.0' );
		app()->maybeUpgrade();
		update_option( 'sb_db_version', '0.9.1' );
		app()->maybeUpgrade();

		$this->assertSame( 1, FailingMigration::$runs );
		$this->assertFalse( Schema::hasTable( 'sb_bookings' ), 'A finished migration ran again.' );
		$this->assertSame( SOLO_BOOKING_VERSION, get_option( 'sb_db_version' ) );
	}

	public function test_a_request_that_waited_for_the_lock_sees_what_the_other_one_ran(): void {
		global $wpdb;
		app()->maybeUpgrade();

		// What this request read before it waited for the lock.
		$before = get_option( Migrator::OPTION );

		// What the other request stored meanwhile.
		$after = maybe_serialize( array_merge( $before, [ 'FailingMigration' ] ) );
		$wpdb->update( $wpdb->options, [ 'option_value' => $after ], [ 'option_name' => Migrator::OPTION ] );

		( new Migrator() )->run( [ new FailingMigration() ] );

		$this->assertSame( 0, FailingMigration::$runs );
	}

	public function test_no_migration_runs_once_the_version_is_stored(): void {
		app()->maybeUpgrade();

		app()->withMigrations( [ FailingMigration::class ] );
		app()->maybeUpgrade();

		$this->assertSame( 0, FailingMigration::$runs );
		$this->assertSame( SOLO_BOOKING_VERSION, get_option( 'sb_db_version' ) );
	}

	public function test_a_failed_migration_is_logged_and_stores_no_version(): void {
		$errors = [];
		add_filter(
			'upload_dir',
			static function ( array $dirs ): array {
				$dirs['basedir'] = get_temp_dir() . 'sb-install-test';
				return $dirs;
			}
		);

		app()->withMigrations( array_merge( $this->migrations, [ FailingMigration::class ] ) );
		app()->maybeUpgrade();

		$this->assertFalse( get_option( 'sb_db_version' ) );
		$this->assertCount( count( $this->migrations ), get_option( Migrator::OPTION ) );
		foreach ( (array) glob( get_temp_dir() . 'sb-install-test/solo-booking/error-*.log' ) as $file ) {
			$errors[] = (string) file_get_contents( $file ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
			wp_delete_file( $file );
		}
		$this->assertStringContainsString( 'forced migration failure', implode( '', $errors ) );

		FailingMigration::$fail = false;
		app()->maybeUpgrade();
		$this->assertSame( 2, FailingMigration::$runs );
		$this->assertSame( SOLO_BOOKING_VERSION, get_option( 'sb_db_version' ) );
	}

	public function test_activation_seeds_the_self_service_defaults(): void {
		app()->maybeUpgrade();
		( new SeedDefaultOptions() )->handle();

		$this->assertSame( '24', Option::get( 'reminder_hours' ) );
		$this->assertSame( '1', Option::get( 'allow_customer_cancel' ) );
		$this->assertSame( '24', Option::get( 'cancel_cutoff_hours' ) );
	}
}
