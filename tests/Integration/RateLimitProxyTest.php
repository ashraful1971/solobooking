<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Http\Middleware\RateLimitMiddleware;
use Techimium\SoloBooking\Core\Http\Request;

class RateLimitProxyTest extends IntegrationTestCase {

	public function test_the_right_most_forwarded_ip_is_used_when_the_prefixed_constant_is_set(): void {
		define( 'SOLO_BOOKING_TRUSTED_PROXY', true );
		$_SERVER['REMOTE_ADDR']          = '10.0.0.1';
		$_SERVER['HTTP_X_FORWARDED_FOR'] = '198.51.100.7, 203.0.113.9';

		( new RateLimitMiddleware() )->handle( new Request(), 'test', '5' );

		$this->assertSame( 1, (int) get_transient( 'sb_rate_test_' . md5( '203.0.113.9' ) ) );
		$this->assertFalse( get_transient( 'sb_rate_test_' . md5( '198.51.100.7' ) ) );

		unset( $_SERVER['HTTP_X_FORWARDED_FOR'], $_SERVER['REMOTE_ADDR'] );
	}
}
