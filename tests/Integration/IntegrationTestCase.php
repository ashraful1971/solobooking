<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\Http\Request;
use WP_REST_Request;
use WP_REST_Response;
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

		$wpdb->query( "DELETE FROM {$wpdb->options} WHERE option_name LIKE '%\\_sb\\_rate\\_%'" );
		delete_option( 'sb_slots_version' );
		wp_cache_flush();
		Option::written();
	}

	/** @var array<int, array{to: string[], subject: string, message: string, headers: mixed, attachments: array}> */
	protected array $sentMail = array();

	/** Capture wp_mail() instead of sending it. */
	protected function captureMail(): void {
		$this->sentMail = array();

		add_filter(
			'pre_wp_mail',
			function ( $short, $atts ) {
				$atts['to']       = (array) $atts['to'];
				$this->sentMail[] = $atts;

				return true;
			},
			10,
			2
		);
	}

	/** @return array[] Captured mail addressed to $email. */
	protected function mailTo( string $email ): array {
		return array_values(
			array_filter(
				$this->sentMail,
				static function ( array $mail ) use ( $email ): bool {
					return in_array( $email, $mail['to'], true );
				}
			)
		);
	}

	/** Dispatch through the real REST server (routes, permission callbacks and middleware included). */
	protected function dispatch( string $method, string $route, array $body = array(), array $headers = array() ): WP_REST_Response {
		$request = new WP_REST_Request( $method, '/solo-booking/v1' . $route );

		if ( 'GET' === $method ) {
			$request->set_query_params( $body );
		} else {
			$request->set_header( 'Content-Type', 'application/json' );
			$request->set_body( (string) wp_json_encode( $body ) );
		}

		foreach ( $headers as $name => $value ) {
			$request->set_header( $name, $value );
		}

		$response = rest_get_server()->dispatch( $request );
		$response->set_data( json_decode( (string) wp_json_encode( $response->get_data() ), true ) );

		// Response::create() reuses one instance, so later calls would rewrite this one.
		return clone $response;
	}

	protected function actAsAdmin(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
	}

	protected function publicNonce(): array {
		return array( 'X-SB-Nonce' => wp_create_nonce( 'solo_booking_public' ) );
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
