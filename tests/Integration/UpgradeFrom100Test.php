<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use ReflectionProperty;
use RuntimeException;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\Application;
use Techimium\SoloBooking\Migrations\AddPaymentReceiptColumns;
use Techimium\SoloBooking\Migrations\AddServiceTileColor;
use Techimium\SoloBooking\Migrations\BaseMigration;
use Techimium\SoloBooking\Support\TileColor;
use function Techimium\SoloBooking\app;

// phpcs:disable WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.InterpolatedNotPrepared,Generic.Files.OneObjectStructurePerFile -- builds a 1.0.0 schema by hand.

/** A migration that fails, to prove a broken upgrade keeps the stored version. */
class FailingUpgradeMigration extends BaseMigration {
	public function up(): void {
		throw new RuntimeException( 'forced upgrade failure' );
	}

	public function down(): void {}
}

/**
 * A 1.0.0 database (the 1.0.0 migration list, without the columns added since) with data,
 * upgraded the way WordPress does it: the files change and the next request runs maybe_upgrade().
 */
class UpgradeFrom100Test extends IntegrationTestCase {

	private const TABLES = array( 'sb_bookings', 'sb_payments', 'sb_booking_types', 'sb_options', 'sb_schedule_exceptions' );

	/** @var string[] */
	private array $migrations;

	public function set_up() {
		parent::set_up();
		$this->migrations = $this->migrationList();
		$this->installVersion100();
	}

	public function tear_down() {
		app()->with_migrations( $this->migrations );
		parent::tear_down();

		// DDL commits implicitly, so the rows and version written here outlive the rollback.
		global $wpdb;
		$this->runMigrations( $this->migrations );
		$wpdb->query( 'SET FOREIGN_KEY_CHECKS = 0' );
		foreach ( self::TABLES as $table ) {
			$wpdb->query( "DELETE FROM {$wpdb->prefix}{$table}" );
		}
		$wpdb->query( 'SET FOREIGN_KEY_CHECKS = 1' );
		update_option( 'sb_db_version', SOLO_BOOKING_VERSION );
		$wpdb->query( 'COMMIT' );
		wp_cache_flush();
	}

	private function migrationList(): array {
		$property = new ReflectionProperty( Application::class, 'migrations' );
		$property->setAccessible( true );

		return $property->getValue( app() );
	}

	private function runMigrations( array $list ): void {
		foreach ( $list as $migration ) {
			( new $migration() )->up();
		}
	}

	private function installVersion100(): void {
		global $wpdb;

		$wpdb->query( 'SET FOREIGN_KEY_CHECKS = 0' );
		foreach ( self::TABLES as $table ) {
			$wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}{$table}" );
		}
		$wpdb->query( 'SET FOREIGN_KEY_CHECKS = 1' );

		$this->runMigrations( array_diff( $this->migrations, array( AddServiceTileColor::class, AddPaymentReceiptColumns::class ) ) );
		// The Create* migrations already declare the newer columns; take them off again.
		( new AddPaymentReceiptColumns() )->down();
		( new AddServiceTileColor() )->down();

		$this->assertNotContains( 'tile_color', $this->columns( 'sb_booking_types' ) );
		$this->assertNotContains( 'paid_at', $this->columns( 'sb_payments' ) );

		$this->seed();
		update_option( 'sb_db_version', '1.0.0' );
		wp_cache_flush();
		Option::written();
	}

	private function columns( string $table ): array {
		global $wpdb;

		return $wpdb->get_col( "SHOW COLUMNS FROM {$wpdb->prefix}{$table}" );
	}

	private function insert( string $table, array $row ): int {
		global $wpdb;

		$wpdb->insert( $wpdb->prefix . $table, $row );

		return (int) $wpdb->insert_id;
	}

	private function seed(): void {
		$massage = $this->insert(
			'sb_booking_types',
			array(
				'name'           => 'Massage',
				'price'          => 6000,
				'duration'       => 60,
				'deposit_type'   => 'percent',
				'deposit_amount' => 50,
				'created_at'     => '2026-10-01 09:00:00',
				'updated_at'     => '2026-10-01 09:00:00',
			)
		);
		$consult = $this->insert(
			'sb_booking_types',
			array(
				'name'       => 'Consultation',
				'price'      => 3000,
				'duration'   => 30,
				'active'     => 0,
				'created_at' => '2026-10-01 09:00:00',
				'updated_at' => '2026-10-02 09:00:00',
			)
		);

		$payments = array(
			'card'    => array(
				'amount'         => 6000,
				'method'         => 'stripe',
				'transaction_id' => 'pi_card',
				'status'         => 'completed',
				'data'           => wp_json_encode(
					array(
						'id'      => 'pi_card',
						'paid_at' => '2026-11-02 10:00:00',
					)
				),
			),
			'cash'    => array(
				'amount' => 3000,
				'method' => 'cash',
				'status' => 'completed',
				'data'   => wp_json_encode( array( 'paid_at' => '2026-11-03 11:00:00' ) ),
			),
			'partial' => array(
				'amount'         => 6000,
				'method'         => 'stripe',
				'transaction_id' => 'pi_partial',
				'status'         => 'completed',
				'data'           => wp_json_encode(
					array(
						'id'              => 'pi_partial',
						'paid_at'         => '2026-11-04 12:00:00',
						'amount_refunded' => 1500,
					)
				),
			),
			'full'    => array(
				'amount'         => 3000,
				'method'         => 'stripe',
				'transaction_id' => 'pi_full',
				'status'         => 'refunded',
				'data'           => wp_json_encode( array( 'id' => 'pi_full' ) ),
				'updated_at'     => '2026-11-05 13:00:00',
			),
			'unpaid'  => array(
				'amount' => 3000,
				'method' => 'cash',
				'status' => 'pending',
				'data'   => null,
			),
		);

		$bookingNumber = 0;
		foreach ( $payments as $key => $payment ) {
			$payment  += array(
				'created_at' => '2026-11-01 08:00:00',
				'updated_at' => '2026-11-06 08:00:00',
			);
			$paymentId = $this->insert( 'sb_payments', $payment );
			$paid      = 'pending' === $payment['status'] ? 0 : $payment['amount'];
			++$bookingNumber;
			$this->insert(
				'sb_bookings',
				array(
					'booking_type_id' => 0 === $bookingNumber % 2 ? $consult : $massage,
					'payment_id'      => $paymentId,
					'name'            => "Client $key",
					'phone'           => '5550100',
					'email'           => "$key@example.com",
					'amount'          => $payment['amount'],
					'paid_amount'     => $paid,
					'start_local'     => "2026-11-1{$bookingNumber} 10:00:00",
					'end_local'       => "2026-11-1{$bookingNumber} 11:00:00",
					'start_utc'       => "2026-11-1{$bookingNumber} 10:00:00",
					'end_utc'         => "2026-11-1{$bookingNumber} 11:00:00",
					'status'          => 'approved',
					'created_at'      => '2026-11-01 08:00:00',
					'updated_at'      => '2026-11-06 08:00:00',
				)
			);
		}

		foreach ( array(
			'currency'      => 'EUR',
			'business_name' => 'Studio',
			'availability'  => '{"monday":[{"start":"09:00:00","end":"17:00:00"}]}',
		) as $name => $value ) {
			$this->insert(
				'sb_options',
				array(
					'name'  => $name,
					'value' => $value,
				)
			);
		}
		$this->insert(
			'sb_schedule_exceptions',
			array(
				'type'      => 'block',
				'start_utc' => '2026-12-24 00:00:00',
				'end_utc'   => '2026-12-26 00:00:00',
				'title'     => 'Holidays',
			)
		);
		$this->insert(
			'sb_schedule_exceptions',
			array(
				'type'      => 'open',
				'start_utc' => '2026-12-27 10:00:00',
				'end_utc'   => '2026-12-27 14:00:00',
			)
		);
	}

	/** Every row of every plugin table, keyed by table. */
	private function snapshot(): array {
		global $wpdb;

		$rows = array();
		foreach ( self::TABLES as $table ) {
			$rows[ $table ] = $wpdb->get_results( "SELECT * FROM {$wpdb->prefix}{$table} ORDER BY id", ARRAY_A );
		}

		return $rows;
	}

	private function withoutNewColumns( array $snapshot ): array {
		foreach ( $snapshot['sb_booking_types'] as $i => $row ) {
			unset( $snapshot['sb_booking_types'][ $i ]['tile_color'] );
		}
		foreach ( $snapshot['sb_payments'] as $i => $row ) {
			unset( $snapshot['sb_payments'][ $i ]['paid_at'], $snapshot['sb_payments'][ $i ]['refunded_amount'] );
		}
		foreach ( $snapshot['sb_bookings'] as $i => $row ) {
			unset( $snapshot['sb_bookings'][ $i ]['paid_amount'] );
		}

		return $snapshot;
	}

	private function byEmail( array $snapshot ): array {
		$bookings = array();
		foreach ( $snapshot['sb_bookings'] as $booking ) {
			$payment                       = current( wp_list_filter( $snapshot['sb_payments'], array( 'id' => $booking['payment_id'] ) ) );
			$bookings[ $booking['email'] ] = array( $booking, $payment );
		}

		return $bookings;
	}

	public function test_the_next_request_migrates_and_back_fills_without_losing_data(): void {
		$before = $this->snapshot();

		app()->maybe_upgrade();

		$after = $this->snapshot();
		$this->assertSame( SOLO_BOOKING_VERSION, get_option( 'sb_db_version' ) );
		$this->assertSame( '1.1.0', SOLO_BOOKING_VERSION );
		$this->assertSame( array_map( 'count', $before ), array_map( 'count', $after ) );
		$this->assertEquals( $this->withoutNewColumns( $before ), $this->withoutNewColumns( $after ) );

		foreach ( $after['sb_booking_types'] as $type ) {
			$this->assertContains( $type['tile_color'], TileColor::PALETTE );
		}
		$this->assertNotSame( $after['sb_booking_types'][0]['tile_color'], $after['sb_booking_types'][1]['tile_color'] );

		$rows = $this->byEmail( $after );
		$this->assertSame( array( '2026-11-02 10:00:00', '0', '6000' ), array( $rows['card@example.com'][1]['paid_at'], $rows['card@example.com'][1]['refunded_amount'], $rows['card@example.com'][0]['paid_amount'] ) );
		$this->assertSame( array( '2026-11-03 11:00:00', '0', '3000' ), array( $rows['cash@example.com'][1]['paid_at'], $rows['cash@example.com'][1]['refunded_amount'], $rows['cash@example.com'][0]['paid_amount'] ) );
		$this->assertSame( array( '2026-11-04 12:00:00', '1500', '4500' ), array( $rows['partial@example.com'][1]['paid_at'], $rows['partial@example.com'][1]['refunded_amount'], $rows['partial@example.com'][0]['paid_amount'] ) );
		$this->assertSame( array( '2026-11-05 13:00:00', '3000', '0' ), array( $rows['full@example.com'][1]['paid_at'], $rows['full@example.com'][1]['refunded_amount'], $rows['full@example.com'][0]['paid_amount'] ) );
		$this->assertSame( array( null, '0', '0' ), array( $rows['unpaid@example.com'][1]['paid_at'], $rows['unpaid@example.com'][1]['refunded_amount'], $rows['unpaid@example.com'][0]['paid_amount'] ) );
	}

	public function test_a_second_request_runs_nothing_and_changes_nothing(): void {
		app()->maybe_upgrade();
		$first = $this->snapshot();

		app()->with_migrations( array( FailingUpgradeMigration::class ) );
		app()->maybe_upgrade();

		$this->assertSame( $first, $this->snapshot() );
		$this->assertSame( SOLO_BOOKING_VERSION, get_option( 'sb_db_version' ) );
	}

	public function test_a_failed_migration_is_logged_and_keeps_the_old_version(): void {
		$errors = array();
		add_filter(
			'upload_dir',
			static function ( array $dirs ): array {
				$dirs['basedir'] = get_temp_dir() . 'sb-upgrade-test';
				return $dirs;
			}
		);

		app()->with_migrations( array_merge( $this->migrations, array( FailingUpgradeMigration::class ) ) );
		app()->maybe_upgrade();

		$this->assertSame( '1.0.0', get_option( 'sb_db_version' ) );
		foreach ( (array) glob( get_temp_dir() . 'sb-upgrade-test/solo-booking/error-*.log' ) as $file ) {
			$errors[] = (string) file_get_contents( $file ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
			wp_delete_file( $file );
		}
		$this->assertStringContainsString( 'Solo Booking upgrade failed: forced upgrade failure', implode( '', $errors ) );
	}
}
