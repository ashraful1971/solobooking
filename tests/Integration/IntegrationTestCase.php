<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingSource;
use Techimium\SoloBooking\App\Constants\PaymentPurpose;
use Techimium\SoloBooking\App\DTOs\AdminBookingData;
use Techimium\SoloBooking\App\DTOs\PublicBookingData;
use Techimium\SoloBooking\App\Http\Resources\BookingConfirmationResource;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Booking\BookingService;
use Techimium\SoloBooking\App\Services\Booking\PublicBookingService;
use Techimium\SoloBooking\Core\Routing\ControllerDispatcher;
use WP_REST_Request;
use WP_REST_Response;
use WP_UnitTestCase;
use function Techimium\SoloBooking\app;

/**
 * The plugin opens its own transactions (DB::transaction), which implicitly commit
 * WP_UnitTestCase's per-test transaction, so rollback cannot isolate tests. State is
 * reset by emptying the plugin tables instead.
 */
abstract class IntegrationTestCase extends WP_UnitTestCase {

	private const TABLES = [ 'sb_bookings', 'sb_payments', 'sb_booking_types', 'sb_options', 'sb_schedule_exceptions' ];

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
	protected array $sentMail = [];

	/** Capture wp_mail() instead of sending it. */
	protected function captureMail(): void {
		$this->sentMail = [];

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
	protected function dispatch( string $method, string $route, array $body = [], array $headers = [] ): WP_REST_Response {
		$request = new WP_REST_Request( $method, '/solo-booking/v1' . $route );

		if ( $method === 'GET' ) {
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

		return $response;
	}

	/** @var array<int, array{method: string, path: string, body: array, headers: array}> Requests sent to the faked Stripe. */
	protected array $stripeCalls = [];

	/**
	 * Answer requests to Stripe instead of sending them.
	 *
	 * @param callable $answer Receives "METHOD path"; returns [ decoded body, status ] or a WP_Error.
	 */
	protected function fakeStripe( callable $answer ): void {
		$this->stripeCalls = [];

		remove_all_filters( 'pre_http_request' );
		add_filter(
			'pre_http_request',
			function ( $short, array $args, string $url ) use ( $answer ) {
				$path = (string) preg_replace( '#^https://api\\.stripe\\.com/v1/|\\?.*$#', '', $url );
				parse_str( (string) $args['body'], $body );
				$this->stripeCalls[] = [
					'method'  => $args['method'],
					'path'    => $path,
					'body'    => $body,
					'headers' => $args['headers'],
				];

				$result = $answer( $args['method'] . ' ' . $path );
				if ( is_wp_error( $result ) ) {
					return $result;
				}

				return [
					'headers'  => [],
					'body'     => (string) wp_json_encode( $result[0] ),
					'response' => [
						'code'    => $result[1],
						'message' => '',
					],
					'cookies'  => [],
				];
			},
			10,
			3
		);
	}

	/** @return string[] The faked requests as "METHOD path". */
	protected function stripeLog(): array {
		return array_map( static fn ( array $call ) => $call['method'] . ' ' . $call['path'], $this->stripeCalls );
	}

	protected function actAsAdmin(): void {
		wp_set_current_user( self::factory()->user->create( [ 'role' => 'administrator' ] ) );
	}

	protected function publicNonce(): array {
		return [ 'X-SB-Nonce' => wp_create_nonce( 'solo_booking_public' ) ];
	}

	protected function setOption( string $name, string $value ): void {
		Option::set( $name, $value );
	}

	/** Timestamps are not mass-assignable, so tests that need a past one write it directly. */
	protected function setTimestamp( string $table, int $id, string $column, string $value ): void {
		global $wpdb;

		$wpdb->update( $wpdb->prefix . $table, [ $column => $value ], [ 'id' => $id ] );
	}

	protected function createBookingType( array $overrides = [] ): BookingType {
		return BookingType::create(
			array_merge(
				[
					'name'           => 'Consultation',
					'price'          => 5000,
					'duration'       => 60,
					'deposit_type'   => 'fixed',
					'deposit_amount' => 2000,
					'buffer_time'    => 0,
				],
				$overrides
			)
		);
	}

	/** A stored booking; what every booking has, such as its currency, needs no mention in the test. */
	protected function storeBooking( array $columns ): Booking {
		return Booking::create(
			array_merge(
				[
					'service_name' => BookingType::findOrFail( $columns['booking_type_id'] )->name,
					'currency'     => 'USD',
					'source'       => BookingSource::ADMIN,
				],
				$columns
			)
		);
	}

	protected function storePayment( Booking $booking, array $columns ): Payment {
		return Payment::create(
			array_merge(
				[
					'booking_id' => $booking->id,
					'purpose'    => PaymentPurpose::whenBooking( $columns['amount'], $booking->amount ),
					'currency'   => $booking->currency,
				],
				$columns
			)
		);
	}

	protected function futureDate( int $days = 3 ): string {
		return gmdate( 'Y-m-d', strtotime( "+{$days} days" ) );
	}

	protected function publicPayload( object $type, string $startTime, array $overrides = [] ): array {
		return array_merge(
			[
				'booking_type_id' => (int) $type->id,
				'name'            => 'Jane Doe',
				'phone'           => '5551234',
				'email'           => 'jane@example.com',
				'date'            => $this->futureDate(),
				'start_time'      => $startTime,
			],
			$overrides
		);
	}

	/** Book through the public service; the result is what the endpoint would send. */
	protected function bookPublicly( array $data ): array {
		$confirmation = app( PublicBookingService::class )->book( PublicBookingData::fromArray( $data ) );

		return BookingConfirmationResource::make( $confirmation )->toArray();
	}

	protected function bookAsAdmin( array $data ): Booking {
		return app( BookingService::class )->createFromAdmin( AdminBookingData::fromArray( $data ) );
	}

	protected function editAsAdmin( int $id, array $data ): Booking {
		return app( BookingService::class )->updateFromAdmin( $id, AdminBookingData::fromArray( $data ) );
	}

	/** Run a controller method the way the router does, without middleware; exceptions reach the test. */
	protected function callAction( string $controller, string $method, array $body = [], array $urlParams = [] ): WP_REST_Response {
		$request = new WP_REST_Request( 'POST' );
		$request->set_body_params( $body );
		$request->set_url_params( array_map( 'strval', $urlParams ) );

		return app( ControllerDispatcher::class )->dispatch( $controller, $method, $request );
	}
}
