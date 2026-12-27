<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Support\StripeSignature;

class StripeSignatureTest extends TestCase {

	private const NOW     = 1700000000;
	private const SECRET  = 'whsec_test';
	private const PAYLOAD = '{"id":"evt_1"}';

	private function sign( int $time = self::NOW, string $secret = self::SECRET ): string {
		return hash_hmac( 'sha256', $time . '.' . self::PAYLOAD, $secret );
	}

	private function isValid( string $header, string $payload = self::PAYLOAD, string $secret = self::SECRET ): bool {
		return StripeSignature::isValid( $payload, $header, $secret, self::NOW );
	}

	public function test_a_signed_payload_is_valid(): void {
		$this->assertTrue( $this->isValid( 't=' . self::NOW . ',v1=' . $this->sign() ) );
	}

	public function test_one_match_is_enough_while_the_secret_is_rolled(): void {
		$this->assertTrue( $this->isValid( 't=' . self::NOW . ',v1=' . $this->sign( self::NOW, 'whsec_old' ) . ',v1=' . $this->sign() . ',v0=ff' ) );
	}

	public function test_anything_else_is_refused(): void {
		$good = 't=' . self::NOW . ',v1=' . $this->sign();
		$old  = self::NOW - StripeSignature::TOLERANCE - 1;

		$this->assertFalse( $this->isValid( $good, '{"id":"evt_2"}' ), 'changed payload' );
		$this->assertFalse( $this->isValid( $good, self::PAYLOAD, 'whsec_other' ), 'other secret' );
		$this->assertFalse( $this->isValid( 't=' . self::NOW . ',v1=' . $this->sign( self::NOW, '' ), self::PAYLOAD, '' ), 'no secret saved' );
		$this->assertFalse( $this->isValid( "t={$old},v1=" . $this->sign( $old ) ), 'replayed later' );
		$this->assertFalse( $this->isValid( 't=' . self::NOW . ',v0=' . $this->sign() ), 'other scheme' );
		$this->assertFalse( $this->isValid( '' ) );
	}
}
