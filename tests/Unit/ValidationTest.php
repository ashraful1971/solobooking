<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\Core\Validation\Validator;

/**
 * Covers the length-vs-value semantics of min:/max:. Only rules that are pure
 * PHP are exercised here — `exists:`/`active:` need a live $wpdb.
 */
class ValidationTest extends TestCase {

	public function test_max_measures_string_length_not_numeric_value(): void {
		$v = Validator::make(
			array( 'phone' => '5551234' ),
			array( 'phone' => array( 'required', 'max:30' ) )
		);

		$this->assertFalse( $v->failed(), 'An all-digit phone within the length limit must pass: ' . $v->getMessage() );
	}

	public function test_max_still_rejects_an_over_length_numeric_string(): void {
		$v = Validator::make(
			array( 'phone' => str_repeat( '9', 31 ) ),
			array( 'phone' => array( 'required', 'max:30' ) )
		);

		$this->assertTrue( $v->failed() );
	}

	public function test_max_measures_length_for_non_numeric_strings(): void {
		$v = Validator::make(
			array( 'name' => str_repeat( 'a', 151 ) ),
			array( 'name' => array( 'required', 'max:150' ) )
		);

		$this->assertTrue( $v->failed() );
	}

	public function test_min_compares_value_when_the_field_is_declared_numeric(): void {
		$tooSmall = Validator::make(
			array( 'duration' => '0' ),
			array( 'duration' => array( 'required', 'integer', 'min:1' ) )
		);
		$this->assertTrue( $tooSmall->failed(), 'duration 0 must fail min:1' );

		$ok = Validator::make(
			array( 'duration' => '30' ),
			array( 'duration' => array( 'required', 'integer', 'min:1' ) )
		);
		$this->assertFalse( $ok->failed(), 'duration 30 must pass min:1: ' . $ok->getMessage() );
	}

	public function test_max_compares_value_when_the_field_is_declared_numeric(): void {
		$v = Validator::make(
			array( 'percent' => '101' ),
			array( 'percent' => array( 'numeric', 'max:100' ) )
		);

		$this->assertTrue( $v->failed(), 'A numeric field over its max must fail on value' );
	}

	public function test_messages_use_the_supplied_label_and_fall_back_to_a_humanised_key(): void {
		$labelled = Validator::make( array( 'start_time' => '' ), array( 'start_time' => array( 'required' ) ), array( 'start_time' => 'Time' ) );
		$this->assertSame( 'Time is required.', $labelled->getMessage() );

		$fallback = Validator::make( array( 'customer_tz' => '' ), array( 'customer_tz' => array( 'required' ) ) );
		$this->assertSame( 'Customer tz is required.', $fallback->getMessage() );
	}
}
