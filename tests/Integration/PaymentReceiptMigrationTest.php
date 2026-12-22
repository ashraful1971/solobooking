<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\Enums\PaymentMethod;
use Techimium\SoloBooking\Enums\PaymentStatus;
use Techimium\SoloBooking\Migrations\AddPaymentReceiptColumns;

class PaymentReceiptMigrationTest extends IntegrationTestCase {

	public function tear_down() {
		( new AddPaymentReceiptColumns() )->up();
		parent::tear_down();
	}

	private function columns(): array {
		global $wpdb;

		return $wpdb->get_col( "SHOW COLUMNS FROM {$wpdb->prefix}sb_payments" );
	}

	private function hasIndex(): bool {
		global $wpdb;

		return null !== $wpdb->get_var( "SHOW INDEX FROM {$wpdb->prefix}sb_payments WHERE Key_name = 'idx_paid_at'" );
	}

	/** A row as a release before the columns stored it. */
	private function legacy( string $status, ?array $data, string $updatedAt = '2026-11-02 08:00:00' ): int {
		global $wpdb;

		$wpdb->insert(
			$wpdb->prefix . 'sb_payments',
			array(
				'amount'     => 2000,
				'method'     => PaymentMethod::STRIPE,
				'status'     => $status,
				'data'       => null === $data ? null : wp_json_encode( $data ),
				'created_at' => '2026-11-01 08:00:00',
				'updated_at' => $updatedAt,
			)
		);

		return (int) $wpdb->insert_id;
	}

	private function row( int $id ): array {
		global $wpdb;

		return $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$wpdb->prefix}sb_payments WHERE id = %d", $id ), ARRAY_A );
	}

	public function test_columns_and_index_exist_after_install(): void {
		$this->assertContains( 'paid_at', $this->columns() );
		$this->assertContains( 'refunded_amount', $this->columns() );
		$this->assertTrue( $this->hasIndex() );
	}

	public function test_backfill_from_json_with_updated_at_fallback_and_a_second_run_changes_nothing(): void {
		$migration = new AddPaymentReceiptColumns();
		$migration->down();
		$this->assertNotContains( 'paid_at', $this->columns() );
		$this->assertFalse( $this->hasIndex() );

		$json     = $this->legacy( PaymentStatus::COMPLETED, array( 'paid_at' => '2026-11-05 10:00:00', 'amount_refunded' => 500 ) );
		$noJson   = $this->legacy( PaymentStatus::COMPLETED, null, '2026-11-03 09:30:00' );
		$refunded = $this->legacy( PaymentStatus::REFUNDED, array( 'id' => 'pi_1' ) );
		$pending  = $this->legacy( PaymentStatus::PENDING, null );

		$migration->up();
		$first = array_map( array( $this, 'row' ), array( $json, $noJson, $refunded, $pending ) );

		$this->assertSame( '2026-11-05 10:00:00', $first[0]['paid_at'] );
		$this->assertSame( '500', (string) $first[0]['refunded_amount'] );
		$this->assertSame( '2026-11-03 09:30:00', $first[1]['paid_at'] );
		$this->assertSame( '0', (string) $first[1]['refunded_amount'] );
		$this->assertSame( '2000', (string) $first[2]['refunded_amount'] );
		$this->assertNull( $first[3]['paid_at'] );
		$this->assertTrue( $this->hasIndex() );

		$migration->up();
		$this->assertSame( $first, array_map( array( $this, 'row' ), array( $json, $noJson, $refunded, $pending ) ) );
	}

	public function test_down_restores_the_json_keys_then_drops_columns_and_index(): void {
		$payment = Payment::create(
			array(
				'amount'          => 2000,
				'method'          => PaymentMethod::STRIPE,
				'status'          => PaymentStatus::COMPLETED,
				'data'            => array( 'id' => 'pi_9' ),
				'paid_at'         => '2026-11-05 10:00:00',
				'refunded_amount' => 500,
			)
		);

		( new AddPaymentReceiptColumns() )->down();

		$row  = $this->row( $payment->id );
		$data = json_decode( $row['data'], true );
		$this->assertSame( array( 'id' => 'pi_9', 'paid_at' => '2026-11-05 10:00:00', 'amount_refunded' => 500 ), $data );
		$this->assertArrayNotHasKey( 'paid_at', $row );
		$this->assertArrayNotHasKey( 'refunded_amount', $row );
		$this->assertFalse( $this->hasIndex() );

		( new AddPaymentReceiptColumns() )->up();
		$row = $this->row( $payment->id );
		$this->assertSame( '2026-11-05 10:00:00', $row['paid_at'] );
		$this->assertSame( '500', (string) $row['refunded_amount'] );
	}

	private function bookingFor( int $paymentId, int $paidAmount ): int {
		$type = $this->createBookingType();

		return (int) Booking::create(
			array(
				'booking_type_id' => $type->id,
				'payment_id'      => $paymentId,
				'name'            => 'Legacy',
				'phone'           => '5550100',
				'email'           => 'legacy-' . $paymentId . '@example.test',
				'amount'          => 2000,
				'paid_amount'     => $paidAmount,
				'start_local'     => '2026-11-10 10:00:00',
				'end_local'       => '2026-11-10 11:00:00',
				'start_utc'       => '2026-11-10 10:00:00',
				'end_utc'         => '2026-11-10 11:00:00',
				'business_tz'     => 'UTC',
				'status'          => BookingStatus::APPROVED,
			)
		)->id;
	}

	private function bookingRow( int $id ): array {
		global $wpdb;

		return $wpdb->get_row( $wpdb->prepare( "SELECT paid_amount, updated_at FROM {$wpdb->prefix}sb_bookings WHERE id = %d", $id ), ARRAY_A );
	}

	public function test_a_legacy_full_refund_with_a_partial_json_amount_becomes_the_full_amount_and_bookings_go_net(): void {
		$migration = new AddPaymentReceiptColumns();
		$migration->down();

		$refunded = $this->legacy( PaymentStatus::REFUNDED, array( 'paid_at' => '2026-11-05 10:00:00', 'amount_refunded' => 500 ) );
		$partial  = $this->legacy( PaymentStatus::COMPLETED, array( 'paid_at' => '2026-11-05 10:00:00', 'amount_refunded' => 500 ) );
		$whole    = $this->legacy( PaymentStatus::COMPLETED, array( 'paid_at' => '2026-11-05 10:00:00' ) );
		$bookings = array( $this->bookingFor( $refunded, 2000 ), $this->bookingFor( $partial, 2000 ), $this->bookingFor( $whole, 2000 ) );
		foreach ( $bookings as $id ) {
			$this->setTimestamp( 'sb_bookings', $id, 'updated_at', '2026-11-06 07:00:00' );
		}

		$migration->up();
		$this->assertSame( '2000', (string) $this->row( $refunded )['refunded_amount'] );
		$this->assertSame( '500', (string) $this->row( $partial )['refunded_amount'] );
		$this->assertSame( array( '0', '1500', '2000' ), array_map( fn ( $id ) => (string) $this->bookingRow( $id )['paid_amount'], $bookings ) );

		$migration->up();
		$this->assertSame( array( '0', '1500', '2000' ), array_map( fn ( $id ) => (string) $this->bookingRow( $id )['paid_amount'], $bookings ) );
		foreach ( $bookings as $id ) {
			$this->assertSame( '2026-11-06 07:00:00', $this->bookingRow( $id )['updated_at'] );
		}
	}

	public function test_back_fills_in_up_and_down_keep_the_update_timestamps(): void {
		$migration = new AddPaymentReceiptColumns();
		$migration->down();

		$ids = array(
			$this->legacy( PaymentStatus::COMPLETED, array( 'paid_at' => '2026-11-05 10:00:00', 'amount_refunded' => 500 ), '2026-11-02 08:00:00' ),
			$this->legacy( PaymentStatus::COMPLETED, null, '2026-11-03 09:30:00' ),
			$this->legacy( PaymentStatus::REFUNDED, array( 'amount_refunded' => 500 ), '2026-11-04 11:15:00' ),
		);
		$before = array( '2026-11-02 08:00:00', '2026-11-03 09:30:00', '2026-11-04 11:15:00' );

		$migration->up();
		$this->assertSame( $before, array_map( fn ( $id ) => $this->row( $id )['updated_at'], $ids ) );
		$migration->down();
		$this->assertSame( $before, array_map( fn ( $id ) => $this->row( $id )['updated_at'], $ids ) );
		$migration->up();
		$this->assertSame( $before, array_map( fn ( $id ) => $this->row( $id )['updated_at'], $ids ) );
	}
}
