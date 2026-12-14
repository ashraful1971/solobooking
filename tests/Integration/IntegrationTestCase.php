<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\Request;
use WP_UnitTestCase;

/**
 * The plugin opens its own transactions (DB::transaction), which implicitly commit
 * WP_UnitTestCase's per-test transaction, so rollback cannot isolate tests. State is
 * reset by emptying the plugin tables instead.
 */
abstract class IntegrationTestCase extends WP_UnitTestCase {

	private const TABLES = array( 'sb_bookings', 'sb_payments', 'sb_booking_types', 'sb_options', 'sb_schedule_exceptions' );

	public function set_up() {
		parent::set_up();

		global $wpdb;

		$wpdb->query( 'SET FOREIGN_KEY_CHECKS = 0' );
		foreach ( self::TABLES as $table ) {
			$wpdb->query( "DELETE FROM {$wpdb->prefix}{$table}" );
		}
		$wpdb->query( 'SET FOREIGN_KEY_CHECKS = 1' );

		delete_option( 'sb_slots_version' );
		wp_cache_flush();
		Option::written();
	}

	protected function setOption( string $name, string $value ): void {
		Option::set( $name, $value );
	}

	/** Timestamps are not mass-assignable, so tests that need a past one write it directly. */
	protected function setTimestamp( string $table, int $id, string $column, string $value ): void {
		global $wpdb;

		$wpdb->update( $wpdb->prefix . $table, array( $column => $value ), array( 'id' => $id ) );
	}

	protected function createBookingType( array $overrides = array() ): BookingType {
		return BookingType::create(
			array_merge(
				array(
					'name'           => 'Consultation',
					'price'          => 5000,
					'duration'       => 60,
					'deposit_type'   => 'fixed',
					'deposit_amount' => 2000,
					'buffer_time'    => 0,
				),
				$overrides
			)
		);
	}

	protected function futureDate( int $days = 3 ): string {
		return gmdate( 'Y-m-d', strtotime( "+{$days} days" ) );
	}

	protected function publicPayload( object $type, string $startTime, array $overrides = array() ): array {
		return array_merge(
			array(
				'booking_type_id' => (int) $type->id,
				'name'            => 'Jane Doe',
				'phone'           => '5551234',
				'email'           => 'jane@example.com',
				'date'            => $this->futureDate(),
				'start_time'      => $startTime,
			),
			$overrides
		);
	}

	protected function request( array $body = array(), array $attributes = array() ): Request {
		$request = new class( $body ) extends Request {
			private array $payload;

			public function __construct( array $payload ) {
				$this->payload = $payload;
			}

			public function get_body() {
				return $this->payload;
			}
		};

		foreach ( $attributes as $name => $value ) {
			$request->$name = $value;
		}

		return $request;
	}
}
