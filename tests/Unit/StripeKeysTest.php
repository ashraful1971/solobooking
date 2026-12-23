<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Constants\FormDesign;
use Techimium\SoloBooking\App\Support\StripeKeys;

class StripeKeysTest extends TestCase {

	public function test_mode_comes_from_the_key_prefix(): void {
		$this->assertSame( 'test', StripeKeys::mode( 'pk_test_abc' ) );
		$this->assertSame( 'live', StripeKeys::mode( 'sk_live_abc' ) );
		$this->assertSame( 'live', StripeKeys::mode( 'rk_live_abc' ) );
		$this->assertSame( 'test', StripeKeys::mode( ' sk_test_abc ' ) );
		$this->assertNull( StripeKeys::mode( 'whsec_abc' ) );
		$this->assertNull( StripeKeys::mode( 'sk_abc' ) );
		$this->assertNull( StripeKeys::mode( '' ) );
	}

	public function test_modes_differ_only_when_both_are_known(): void {
		$this->assertTrue( StripeKeys::modesDiffer( 'pk_live_a', 'sk_test_a' ) );
		$this->assertTrue( StripeKeys::modesDiffer( 'pk_test_a', 'rk_live_a' ) );
		$this->assertFalse( StripeKeys::modesDiffer( 'pk_test_a', 'sk_test_a' ) );
		$this->assertFalse( StripeKeys::modesDiffer( 'pk', 'sk_live_a' ) );
		$this->assertFalse( StripeKeys::modesDiffer( '', '' ) );
	}

	/** @dataProvider shapes */
	public function test_shape_errors( string $field, string $value, ?string $expected ): void {
		$error = StripeKeys::shapeError( $field, $value );

		if ( null === $expected ) {
			$this->assertNull( $error );
			return;
		}

		$this->assertNotNull( $error );
		$this->assertStringContainsString( $expected, $error );
		$this->assertStringNotContainsString( $value, $error );
	}

	public function shapes(): array {
		return array(
			'publishable ok'            => array( StripeKeys::PUBLISHABLE, 'pk_test_51Abc', null ),
			'publishable trimmed'       => array( StripeKeys::PUBLISHABLE, "  pk_live_51Abc\n", null ),
			'empty is not checked'      => array( StripeKeys::SECRET, '', null ),
			'secret ok'                 => array( StripeKeys::SECRET, 'sk_test_51Abc', null ),
			'restricted ok'             => array( StripeKeys::SECRET, 'rk_live_51Abc', null ),
			'webhook ok'                => array( StripeKeys::WEBHOOK, 'whsec_AbC+/=9', null ),
			'secret in publishable'     => array( StripeKeys::PUBLISHABLE, 'sk_live_51Secret', 'This is a secret' ),
			'webhook in publishable'    => array( StripeKeys::PUBLISHABLE, 'whsec_1Secret', 'This is a secret' ),
			'junk in publishable'       => array( StripeKeys::PUBLISHABLE, 'hello world', 'pk_test_' ),
			'publishable in secret'     => array( StripeKeys::SECRET, 'pk_test_51Abc', 'This is a publishable key' ),
			'webhook in secret'         => array( StripeKeys::SECRET, 'whsec_51Abc', 'webhook signing secret' ),
			'junk in secret'            => array( StripeKeys::SECRET, 'sk_51Abc', 'sk_test_' ),
			'secret in webhook'         => array( StripeKeys::WEBHOOK, 'sk_test_51Abc', 'This is an API key' ),
			'junk in webhook'           => array( StripeKeys::WEBHOOK, 'wh-12345', 'whsec_' ),
			'unknown field is not mine' => array( 'currency', 'sk_test_1', null ),
		);
	}

	public function test_form_design_sanitize_whitelists_strings_only(): void {
		$this->assertSame( 'bloom', FormDesign::sanitize( ' Bloom ' ) );
		$this->assertSame( 'tempo', FormDesign::sanitize( 'TEMPO' ) );
		$this->assertNull( FormDesign::sanitize( 'neon' ) );
		$this->assertNull( FormDesign::sanitize( '' ) );
		$this->assertNull( FormDesign::sanitize( array( 'coast' ) ) );
		$this->assertNull( FormDesign::sanitize( 1 ) );
		$this->assertNull( FormDesign::sanitize( null ) );
		$this->assertSame( array( 'coast', 'bloom', 'tempo' ), FormDesign::all() );
	}
}
