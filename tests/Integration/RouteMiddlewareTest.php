<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use ReflectionMethod;
use Techimium\SoloBooking\Core\Contracts\Middleware;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Routing\Route;
use WP_Error;
use WP_REST_Request;

class AllowMiddleware implements Middleware {

	public static $calls = [];

	public function handle( Request $request, string ...$parameters ) {
		self::$calls[] = 'allow';

		return true;
	}
}

class SecondAllowMiddleware implements Middleware {

	public function handle( Request $request, string ...$parameters ) {
		AllowMiddleware::$calls[] = 'second';

		return true;
	}
}

class DenyMiddleware implements Middleware {

	public function handle( Request $request, string ...$parameters ) {
		AllowMiddleware::$calls[] = 'deny';

		return new WP_Error( 'denied', 'No.', [ 'status' => 403 ] );
	}
}

class RouteMiddlewareTest extends IntegrationTestCase {

	private function permission( $middleware ) {
		$route = new Route();
		if ( null !== $middleware ) {
			$route->middleware( $middleware );
		}

		$resolver = new ReflectionMethod( $route, 'permissionCallback' );
		$resolver->setAccessible( true );

		return $resolver->invoke( $route );
	}

	public function set_up() {
		parent::set_up();
		AllowMiddleware::$calls = [];
	}

	public function test_a_route_without_middleware_is_public(): void {
		$this->assertSame( '__return_true', $this->permission( null ) );
	}

	public function test_a_single_class_name_still_works(): void {
		$callback = $this->permission( AllowMiddleware::class );

		$this->assertTrue( $callback( new WP_REST_Request( 'GET', '/x' ) ) );
	}

	public function test_middleware_array_runs_in_order(): void {
		$callback = $this->permission( [ AllowMiddleware::class, SecondAllowMiddleware::class ] );

		$this->assertTrue( $callback( new WP_REST_Request( 'GET', '/x' ) ) );
		$this->assertSame( [ 'allow', 'second' ], AllowMiddleware::$calls );
	}

	public function test_the_first_failing_middleware_stops_the_chain_and_its_error_is_returned(): void {
		$callback = $this->permission( [ AllowMiddleware::class, DenyMiddleware::class ] );

		$result = $callback( new WP_REST_Request( 'GET', '/x' ) );

		$this->assertInstanceOf( WP_Error::class, $result );
		$this->assertSame( [ 'allow', 'deny' ], AllowMiddleware::$calls );
	}

	public function test_a_failing_middleware_short_circuits_later_ones(): void {
		$callback = $this->permission( [ DenyMiddleware::class, AllowMiddleware::class ] );

		$callback( new WP_REST_Request( 'GET', '/x' ) );

		$this->assertSame( [ 'deny' ], AllowMiddleware::$calls );
	}

	public function test_a_missing_middleware_class_is_reported_when_the_route_is_registered(): void {
		$this->expectException( \Techimium\SoloBooking\Core\Exceptions\InvalidMiddlewareException::class );
		$this->permission( 'Nope\\Missing' );
	}

	public function test_admin_endpoints_reject_visitors_and_payments_cannot_be_deleted(): void {
		wp_set_current_user( 0 );
		rest_get_server();

		$this->assertSame( 403, rest_do_request( new WP_REST_Request( 'GET', '/solo-booking/v1/dashboard' ) )->get_status() );
		$this->assertSame( 404, rest_do_request( new WP_REST_Request( 'DELETE', '/solo-booking/v1/payments/1' ) )->get_status() );
	}
}
