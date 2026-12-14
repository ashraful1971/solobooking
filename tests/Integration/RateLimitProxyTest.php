<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Http\Middlewares\RateLimitMiddleware;

class RateLimitProxyTest extends IntegrationTestCase {

	public function test_forwarded_ip_is_used_when_the_prefixed_constant_is_set(): void {
		define( 'SOLO_BOOKING_TRUSTED_PROXY', true );
		$_SERVER['REMOTE_ADDR']          = '10.0.0.1';
		$_SERVER['HTTP_X_FORWARDED_FOR'] = '203.0.113.9, 10.0.0.1';

		( new RateLimitMiddleware() )->handle( null );

		$this->assertSame( 1, (int) get_transient( 'sb_rate_' . md5( '203.0.113.9' ) ) );
		$this->assertFalse( get_transient( 'sb_rate_' . md5( '10.0.0.1' ) ) );

		unset( $_SERVER['HTTP_X_FORWARDED_FOR'], $_SERVER['REMOTE_ADDR'] );
	}
}
