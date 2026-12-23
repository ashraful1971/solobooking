<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use RuntimeException;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Payment\PaymentSettings;
use Techimium\SoloBooking\App\Services\Payment\StripeConnection;
use WP_Error;

class StripeConnectionTest extends IntegrationTestCase {

	private const SECRET   = 'sk_test_51SecretValueAbcd';
	private const LEAK     = 'sk_test_****abcd';
	private const PROVIDER = 'Invalid API Key provided: sk_test_****abcd';

	public function set_up() {
		parent::set_up();

		global $wpdb;
		$wpdb->query( "DELETE FROM {$wpdb->options} WHERE option_name LIKE '%\\_sb\\_stripe\\_check\\_%'" );
		$this->actAsAdmin();
	}

	public function tear_down() {
		wp_set_current_user( 0 );

		parent::tear_down();
	}

	private function connect( string $publishable = 'pk_test_51Pub', string $secret = self::SECRET, string $webhook = 'whsec_51Hook' ): void {
		$this->setOption( 'stripe_publishable_key', $publishable );
		$this->setOption( 'stripe_secret_key', $secret );
		$this->setOption( 'stripe_webhook_secret', $webhook );
	}

	/** Answer the balance check; the webhook endpoint is set up correctly unless a test says otherwise. */
	private function stripeAnswers( callable $balance, ?callable $endpoints = null ): void {
		$endpoints = $endpoints ?? fn () => $this->endpoints();

		$this->fakeStripe( static fn ( string $request ) => $request === 'GET balance' ? $balance() : $endpoints() );
	}

	private function endpoints( array $overrides = [] ): array {
		$endpoint = array_merge(
			[
				'url'            => rest_url( 'solo-booking/v1/stripe/webhook' ),
				'status'         => 'enabled',
				'enabled_events' => StripeConnection::WEBHOOK_EVENTS,
			],
			$overrides
		);

		return [ [ 'data' => [ $endpoint ] ], 200 ];
	}

	private function logText(): string {
		$file = trailingslashit( wp_upload_dir()['basedir'] ) . 'solo-booking/error-' . get_option( 'solo_booking_log_suffix' ) . '.log';

		return file_exists( $file ) ? (string) file_get_contents( $file ) : '';
	}

	private function stripeStatus(): array {
		return $this->dispatch( 'GET', '/options' )->get_data()['stripe'];
	}

	// ── Status in GET /options ───────────────────────────────────────────────

	public function test_status_without_keys(): void {
		$stripe = $this->stripeStatus();

		$this->assertFalse( $stripe['publishable_key_set'] );
		$this->assertFalse( $stripe['secret_key_set'] );
		$this->assertFalse( $stripe['webhook_secret_set'] );
		$this->assertNull( $stripe['mode'] );
		$this->assertFalse( $stripe['mode_mismatch'] );
		$this->assertFalse( $stripe['ready'] );
		$this->assertSame( rest_url( 'solo-booking/v1/stripe/webhook' ), $stripe['webhook_url'] );
		$this->assertSame( [ 'payment_intent.succeeded', 'charge.refunded', 'charge.dispute.created', 'charge.dispute.closed' ], $stripe['webhook_events'] );
		$this->assertSame( wp_parse_url( $stripe['webhook_url'], PHP_URL_SCHEME ) === 'https', $stripe['webhook_url_secure'] );
	}

	public function test_status_with_full_test_keys_is_ready_and_carries_no_secret(): void {
		$this->connect();
		$response = $this->dispatch( 'GET', '/options' );
		$stripe   = $response->get_data()['stripe'];

		$this->assertTrue( $stripe['ready'] );
		$this->assertSame( ( new PaymentSettings() )->acceptsCard(), $stripe['ready'] );
		$this->assertSame( 'test', $stripe['mode'] );
		$this->assertFalse( $stripe['mode_mismatch'] );

		$json = (string) wp_json_encode( $response->get_data() );
		$this->assertStringNotContainsString( self::SECRET, $json );
		$this->assertStringNotContainsString( 'SecretValue', $json );
		$this->assertStringNotContainsString( 'whsec_51Hook', $json );
	}

	public function test_status_reports_mismatched_modes_and_restricted_live_keys(): void {
		$this->connect( 'pk_test_51Pub', 'rk_live_51Restricted' );
		$stripe = $this->stripeStatus();

		$this->assertSame( 'live', $stripe['mode'] );
		$this->assertTrue( $stripe['mode_mismatch'] );
		$this->assertFalse( $stripe['ready'] );
		$this->assertFalse( ( new PaymentSettings() )->acceptsCard() );

		$this->connect( 'pk_live_51Pub', self::SECRET );
		$this->assertTrue( $this->stripeStatus()['mode_mismatch'] );
		$this->assertFalse( $this->stripeStatus()['ready'] );

		$this->connect( 'pk_live_51Pub', 'sk_live_51Secret' );
		$this->assertFalse( $this->stripeStatus()['mode_mismatch'] );
		$this->assertTrue( $this->stripeStatus()['ready'] );

		Option::query()->where( 'name', 'stripe_webhook_secret' )->delete();
		$stripe = $this->stripeStatus();
		$this->assertFalse( $stripe['ready'] );
		$this->assertSame( ( new PaymentSettings() )->acceptsCard(), $stripe['ready'] );
	}

	// ── Key shapes on save ───────────────────────────────────────────────────

	public function test_a_secret_pasted_into_the_publishable_field_is_rejected_without_echo(): void {
		$response = $this->dispatch( 'POST', '/options', [ 'stripe_publishable_key' => self::SECRET ] );

		$this->assertSame( 422, $response->get_status() );
		$this->assertArrayHasKey( 'stripe_publishable_key', $response->get_data()['errors'] );
		$this->assertStringNotContainsString( 'SecretValue', (string) wp_json_encode( $response->get_data() ) );
		$this->assertNull( Option::get( 'stripe_publishable_key' ) );
	}

	public function test_a_rejected_key_writes_nothing_else_in_the_request(): void {
		$response = $this->dispatch(
			'POST',
			'/options',
			[
				'currency'              => 'EUR',
				'stripe_secret_key'     => 'pk_test_51Pub',
				'stripe_webhook_secret' => 'whsec_51Hook',
			]
		);

		$this->assertSame( 422, $response->get_status() );
		$this->assertSame( [ 'stripe_secret_key' ], array_keys( $response->get_data()['errors'] ) );
		$this->assertNull( Option::get( 'currency' ) );
		$this->assertNull( Option::get( 'stripe_webhook_secret' ) );
	}

	public function test_valid_keys_are_trimmed_and_an_empty_secret_keeps_the_stored_one(): void {
		$response = $this->dispatch(
			'POST',
			'/options',
			[
				'stripe_publishable_key' => ' pk_test_51Pub ',
				'stripe_secret_key'      => "\t" . self::SECRET . ' ',
				'stripe_webhook_secret'  => 'whsec_51Hook',
			]
		);
		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( 'pk_test_51Pub', Option::get( 'stripe_publishable_key' ) );
		$this->assertSame( self::SECRET, Option::get( 'stripe_secret_key' ) );

		$this->assertSame( 200, $this->dispatch( 'POST', '/options', [ 'stripe_secret_key' => '' ] )->get_status() );
		$this->assertSame( self::SECRET, Option::get( 'stripe_secret_key' ) );
	}

	// ── POST /stripe/check ───────────────────────────────────────────────────

	public function test_a_working_key_reports_its_mode_from_stripe(): void {
		$this->connect();
		$this->stripeAnswers(
			static function () {
				return [ [ 'livemode' => false ], 200 ];
			}
		);

		$response = $this->dispatch( 'POST', '/stripe/check' );

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( true, $response->get_data()['data']['ok'] );
		$this->assertSame( 'test', $response->get_data()['data']['mode'] );
		$this->assertNull( $response->get_data()['data']['error'] );
		$this->assertNull( $response->get_data()['data']['warning'] );
		$this->assertSame( [ 'GET balance', 'GET webhook_endpoints' ], $this->stripeLog() );
		$this->assertSame( 'Bearer ' . self::SECRET, $this->stripeCalls[0]['headers']['Authorization'] );
	}

	/** @dataProvider webhookProblems */
	public function test_the_check_warns_about_a_webhook_endpoint_that_would_miss_events( ?array $endpoint, string $expected ): void {
		$this->connect();
		$this->stripeAnswers(
			static fn () => [ [ 'livemode' => false ], 200 ],
			fn () => $endpoint === null ? [ [ 'data' => [] ], 200 ] : $this->endpoints( $endpoint )
		);

		$data = $this->dispatch( 'POST', '/stripe/check' )->get_data()['data'];

		$this->assertTrue( $data['ok'], 'the key itself works' );
		$this->assertStringContainsString( $expected, $data['warning'] );
	}

	public function webhookProblems(): array {
		return [
			'none'           => [ null, 'no webhook endpoint' ],
			'another site'   => [ [ 'url' => 'https://other.example/webhook' ], 'no webhook endpoint' ],
			'disabled'       => [ [ 'status' => 'disabled' ], 'disabled' ],
			'missing events' => [ [ 'enabled_events' => [ 'payment_intent.succeeded', 'charge.refunded' ] ], 'charge.dispute.created, charge.dispute.closed' ],
		];
	}

	public function test_no_warning_when_the_endpoint_sends_everything_or_the_key_may_not_read_it(): void {
		$this->connect();

		foreach ( [ fn () => $this->endpoints( [ 'enabled_events' => [ '*' ] ] ), static fn () => [ [ 'error' => [] ], 403 ] ] as $endpoints ) {
			$this->stripeAnswers( static fn () => [ [ 'livemode' => false ], 200 ], $endpoints );
			$data = $this->dispatch( 'POST', '/stripe/check' )->get_data()['data'];
			$this->assertTrue( $data['ok'] );
			$this->assertNull( $data['warning'] );
		}
	}

	public function test_missing_keys_make_no_call(): void {
		$this->stripeAnswers(
			static function () {
				throw new RuntimeException( 'no call expected' );
			}
		);

		$data = $this->dispatch( 'POST', '/stripe/check' )->get_data()['data'];

		$this->assertFalse( $data['ok'] );
		$this->assertSame( 'missing_keys', $data['error'] );
		$this->assertSame( [], $this->stripeCalls );
	}

	/** @dataProvider failures */
	public function test_failures_map_to_fixed_sentences_and_never_leak_provider_text( callable $answer, string $error ): void {
		$this->connect();
		$this->stripeAnswers( $answer );
		$before = strlen( $this->logText() );

		$response = $this->dispatch( 'POST', '/stripe/check' );
		$data     = $response->get_data()['data'];

		$this->assertSame( 200, $response->get_status() );
		$this->assertFalse( $data['ok'] );
		$this->assertSame( $error, $data['error'] );
		$this->assertNotSame( '', $data['message'] );

		$json = (string) wp_json_encode( $response->get_data() );
		$log  = substr( $this->logText(), $before );
		foreach ( [ self::LEAK, 'abcd', 'SecretValue', 'Invalid API Key' ] as $fragment ) {
			$this->assertStringNotContainsString( $fragment, $json );
			$this->assertStringNotContainsString( $fragment, $log );
		}
		$this->assertStringContainsString( 'Stripe connection check failed', $log );
	}

	public function failures(): array {
		$error = static function ( int $status ): callable {
			return static function () use ( $status ) {
				return [
					[
						'error' => [
							'message' => self::PROVIDER,
							'type'    => 'invalid_request_error',
						],
					],
					$status,
				];
			};
		};

		return [
			'401'        => [ $error( 401 ), 'invalid_key' ],
			'403'        => [ $error( 403 ), 'permission' ],
			'network'    => [
				static function () {
					return new WP_Error( 'http_request_failed', 'Could not connect with ' . self::PROVIDER );
				},
				'network',
			],
			'500'        => [ $error( 500 ), 'unexpected' ],
		];
	}

	public function test_checks_are_throttled_per_user_without_calling_stripe(): void {
		$this->connect();
		$this->stripeAnswers(
			static function () {
				return [ [ 'livemode' => true ], 200 ];
			}
		);

		for ( $i = 0; $i < 6; $i++ ) {
			$this->assertSame( 200, $this->dispatch( 'POST', '/stripe/check' )->get_status() );
		}
		$throttled = $this->dispatch( 'POST', '/stripe/check' );
		$this->assertSame( 429, $throttled->get_status() );
		$this->assertSame( 'too_many_requests', $throttled->get_data()['code'] );
		$this->assertCount( 12, $this->stripeCalls );

		$this->actAsAdmin();
		$this->assertSame( 200, $this->dispatch( 'POST', '/stripe/check' )->get_status() );
		$this->assertCount( 14, $this->stripeCalls );
	}

	/** A real HTTP request: dispatch, then the Allow header, which re-runs the permission callbacks. */
	private function serve( string $method, string $route, array $headers = [], string $body = '' ): int {
		$request = new \WP_REST_Request( $method, '/solo-booking/v1' . $route );
		foreach ( $headers as $name => $value ) {
			$request->set_header( $name, $value );
		}
		if ( $body !== '' ) {
			$request->set_header( 'Content-Type', 'application/json' );
			$request->set_body( $body );
		}
		$server = rest_get_server();
		// WP_REST_Server::serve_request() runs rest_post_dispatch, where core hooks rest_send_allow_header.
		$response = rest_send_allow_header( rest_ensure_response( $server->dispatch( $request ) ), $server, $request );

		return $response->get_status();
	}

	public function test_each_real_request_counts_once_against_the_check_limit(): void {
		$this->connect();
		$this->stripeAnswers(
			static function () {
				return [ [ 'livemode' => false ], 200 ];
			}
		);

		for ( $i = 1; $i <= 6; $i++ ) {
			$this->assertSame( 200, $this->serve( 'POST', '/stripe/check' ), "check $i" );
		}
		$this->assertSame( 429, $this->serve( 'POST', '/stripe/check' ) );
		$this->assertCount( 12, $this->stripeCalls );
	}

	public function test_each_real_request_counts_once_against_the_public_booking_limit(): void {
		wp_set_current_user( 0 );
		$nonce = [ 'X-SB-Nonce' => wp_create_nonce( 'solo_booking_public' ) ];

		for ( $i = 1; $i <= 5; $i++ ) {
			$this->assertNotSame( 429, $this->serve( 'POST', '/bookings/book', $nonce, '{}' ), "booking $i" );
		}
		$this->assertSame( 429, $this->serve( 'POST', '/bookings/book', $nonce, '{}' ) );
	}

	// ── DELETE /stripe/connection ────────────────────────────────────────────

	public function test_disconnect_removes_the_keys_and_nothing_else(): void {
		$this->connect();
		$this->setOption( 'currency', 'EUR' );

		$response = $this->dispatch( 'DELETE', '/stripe/connection' );

		$this->assertSame( 200, $response->get_status() );
		foreach ( [ 'stripe_publishable_key', 'stripe_secret_key', 'stripe_webhook_secret' ] as $key ) {
			$this->assertNull( Option::get( $key ), $key );
		}
		$this->assertSame( 'EUR', Option::get( 'currency' ) );
		$this->assertFalse( $this->stripeStatus()['ready'] );
		$this->assertFalse( ( new PaymentSettings() )->acceptsCard() );
	}

	public function test_visitors_and_subscribers_cannot_use_the_stripe_endpoints(): void {
		$this->connect();
		$this->stripeAnswers(
			static function () {
				throw new RuntimeException( 'no call expected' );
			}
		);

		foreach ( [ 0, self::factory()->user->create( [ 'role' => 'subscriber' ] ) ] as $user ) {
			wp_set_current_user( $user );
			$this->assertSame( 403, $this->dispatch( 'POST', '/stripe/check' )->get_status() );
			$this->assertSame( 403, $this->dispatch( 'DELETE', '/stripe/connection' )->get_status() );
			$this->assertSame( 403, $this->dispatch( 'GET', '/options' )->get_status() );
		}

		$this->assertSame( [], $this->stripeCalls );
		$this->assertSame( self::SECRET, Option::get( 'stripe_secret_key' ) );
		$this->assertFalse( get_transient( 'sb_stripe_check_0' ) );
	}
}
