<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use ReflectionProperty;
use RuntimeException;
use Techimium\SoloBooking\App\Hooks\Activation\SeedDefaultOptions;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\Database\Migration;
use Techimium\SoloBooking\Core\Foundation\Application;
use function Techimium\SoloBooking\app;

// phpcs:disable WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.InterpolatedNotPrepared,Generic.Files.OneObjectStructurePerFile -- inspects the schema directly.

/** A migration that fails, to prove a broken install keeps the stored version. */
class FailingMigration extends Migration {
	public static int $runs = 0;

	public function up(): void {
		++self::$runs;
		throw new RuntimeException( 'forced migration failure' );
	}

	public function down(): void {}
}

/** Tables created from nothing by the first request, without activation. */
class SchemaInstallTest extends IntegrationTestCase {

	private const TABLES = array( 'sb_bookings', 'sb_payments', 'sb_booking_types', 'sb_options', 'sb_schedule_exceptions' );

	/** @var string[] */
	private array $migrations;

	public function set_up() {
		parent::set_up();

		$property = new ReflectionProperty( Application::class, 'migrations' );
		$property->setAccessible( true );
		$this->migrations = $property->getValue( app() );

		// The test case turns CREATE/DROP TABLE into temporary tables, which cannot have foreign keys.
		remove_filter( 'query', array( $this, '_create_temporary_tables' ) );
		remove_filter( 'query', array( $this, '_drop_temporary_tables' ) );

		$this->dropTables();
		delete_option( 'sb_db_version' );
		wp_cache_flush();
		Option::written();
	}

	public function tear_down() {
		app()->with_migrations( $this->migrations );
		parent::tear_down();

		// DDL commits implicitly, so what was written here outlives the rollback.
		global $wpdb;
		$this->dropTables();
		foreach ( $this->migrations as $migration ) {
			( new $migration() )->up();
		}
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

		$schema = array();
		foreach ( self::TABLES as $table ) {
			$schema[ $table ] = (string) $wpdb->get_var( "SHOW CREATE TABLE {$wpdb->prefix}{$table}", 1 );
		}

		return $schema;
	}

	public function test_the_first_request_creates_the_whole_schema(): void {
		app()->maybe_upgrade();

		$schema = $this->schema();
		foreach ( $schema as $sql ) {
			$this->assertStringContainsString( 'ENGINE=InnoDB', $sql );
		}
		foreach ( array( '`active`', '`tile_color`' ) as $part ) {
			$this->assertStringContainsString( $part, $schema['sb_booking_types'] );
		}
		foreach ( array( '`paid_at`', '`refunded_amount`', '`idx_paid_at`' ) as $part ) {
			$this->assertStringContainsString( $part, $schema['sb_payments'] );
		}
		foreach ( array( '`manage_seed`', '`reminder_sent_at`', '`idx_status_start_utc`', '`idx_payment_id`', '`idx_email`', '`fk_bookings_booking_type`', '`fk_bookings_payment`' ) as $part ) {
			$this->assertStringContainsString( $part, $schema['sb_bookings'] );
		}
		$this->assertSame( SOLO_BOOKING_VERSION, get_option( 'sb_db_version' ) );
	}

	public function test_running_the_migrations_again_changes_nothing(): void {
		app()->maybe_upgrade();
		$first = $this->schema();

		delete_option( 'sb_db_version' );
		app()->maybe_upgrade();

		$this->assertSame( $first, $this->schema() );
	}

	public function test_no_migration_runs_once_the_version_is_stored(): void {
		app()->maybe_upgrade();

		FailingMigration::$runs = 0;
		app()->with_migrations( array( FailingMigration::class ) );
		app()->maybe_upgrade();

		$this->assertSame( 0, FailingMigration::$runs );
		$this->assertSame( SOLO_BOOKING_VERSION, get_option( 'sb_db_version' ) );
	}

	public function test_a_failed_migration_is_logged_and_stores_no_version(): void {
		$errors = array();
		add_filter(
			'upload_dir',
			static function ( array $dirs ): array {
				$dirs['basedir'] = get_temp_dir() . 'sb-install-test';
				return $dirs;
			}
		);

		app()->with_migrations( array_merge( $this->migrations, array( FailingMigration::class ) ) );
		app()->maybe_upgrade();

		$this->assertFalse( get_option( 'sb_db_version' ) );
		foreach ( (array) glob( get_temp_dir() . 'sb-install-test/solo-booking/error-*.log' ) as $file ) {
			$errors[] = (string) file_get_contents( $file ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
			wp_delete_file( $file );
		}
		$this->assertStringContainsString( 'forced migration failure', implode( '', $errors ) );
	}

	public function test_activation_seeds_the_self_service_defaults(): void {
		app()->maybe_upgrade();
		( new SeedDefaultOptions() )->handle();

		$this->assertSame( '24', Option::get( 'reminder_hours' ) );
		$this->assertSame( '1', Option::get( 'allow_customer_cancel' ) );
		$this->assertSame( '24', Option::get( 'cancel_cutoff_hours' ) );
	}
}
