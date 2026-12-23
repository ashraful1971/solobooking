<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Http\Requests\BookingTypeRequest;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use WP_REST_Request;

class BookingTypeRequestTest extends IntegrationTestCase {

	private function validate( array $overrides ): array {
		$request = new WP_REST_Request( 'POST' );
		$request->set_body_params(
			array_merge(
				[
					'name'           => 'Cut',
					'duration'       => 30,
					'price'          => 5000,
					'deposit_type'   => 'fixed',
					'deposit_amount' => 1000,
				],
				$overrides
			)
		);

		$form = BookingTypeRequest::fromWordPress( $request );
		$form->validateResolved();

		return $form->validated();
	}

	private function assertInvalid( array $overrides ): void {
		try {
			$this->validate( $overrides );
		} catch ( ValidationException $e ) {
			$this->assertNotSame( '', $e->getMessage() );
			return;
		}

		$this->fail( 'Expected a ValidationException for ' . wp_json_encode( $overrides ) );
	}

	public function test_valid_cents_pass(): void {
		$data = $this->validate( [] );

		$this->assertSame( 5000, (int) $data['price'] );
	}

	public function test_zero_price_and_deposit_pass(): void {
		$this->assertSame(
			0,
			(int) $this->validate(
				[
					'price'          => 0,
					'deposit_amount' => 0,
				]
			)['price']
		);
	}

	public function test_price_must_be_a_non_negative_integer(): void {
		$this->assertInvalid( [ 'price' => -1 ] );
		$this->assertInvalid( [ 'price' => 49.99 ] );
		$this->assertInvalid( [ 'price' => '49.99' ] );
		$this->assertInvalid( [ 'price' => 'abc' ] );
	}

	public function test_price_and_deposit_have_a_sane_maximum_and_reject_exponent_strings(): void {
		$this->assertInvalid( [ 'price' => 100000001 ] );
		$this->assertInvalid( [ 'price' => '1e400' ] );
		$this->assertInvalid( [ 'deposit_amount' => '1e4' ] );
		$this->assertSame(
			100000000,
			(int) $this->validate(
				[
					'price'          => 100000000,
					'deposit_amount' => 0,
				]
			)['price']
		);
	}

	public function test_messages_use_human_field_labels(): void {
		$messages = [];
		foreach ( [
			[ 'price' => -1 ],
			[ 'name' => '' ],
			[ 'duration' => -1 ],
			[ 'deposit_amount' => -5 ],
		] as $bad ) {
			try {
				$this->validate( $bad );
			} catch ( ValidationException $e ) {
				$messages[] = $e->getMessage();
			}
		}

		$this->assertSame(
			[ 'Price must be at least 0.', 'Name is required.', 'Duration must be at least 1.', 'Deposit amount must be at least 0.' ],
			$messages
		);
	}

	public function test_deposit_must_be_a_non_negative_integer(): void {
		$this->assertInvalid( [ 'deposit_amount' => -5 ] );
		$this->assertInvalid( [ 'deposit_amount' => 10.5 ] );
	}

	public function test_percent_deposit_is_limited_to_0_100(): void {
		$this->assertInvalid(
			[
				'deposit_type'   => 'percent',
				'deposit_amount' => 101,
			]
		);
		$this->assertSame(
			100,
			(int) $this->validate(
				[
					'deposit_type'   => 'percent',
					'deposit_amount' => 100,
				]
			)['deposit_amount']
		);
	}

	public function test_fixed_deposit_cannot_exceed_the_price(): void {
		$this->assertInvalid( [ 'deposit_amount' => 5001 ] );
		$this->assertSame( 5000, (int) $this->validate( [ 'deposit_amount' => 5000 ] )['deposit_amount'] );
	}

	public function test_a_percent_deposit_above_the_price_value_is_fine(): void {
		$data = $this->validate(
			[
				'price'          => 50,
				'deposit_type'   => 'percent',
				'deposit_amount' => 80,
			]
		);

		$this->assertSame( 80, (int) $data['deposit_amount'] );
	}

	public function test_a_card_deposit_below_the_stripe_minimum_is_refused_when_card_is_accepted(): void {
		$this->setOption( 'stripe_publishable_key', 'pk' );
		$this->setOption( 'stripe_secret_key', 'sk' );
		$this->setOption( 'stripe_webhook_secret', 'whsec' );

		$this->assertInvalid( [ 'deposit_amount' => 30 ] );
		$this->assertInvalid(
			[
				'deposit_type'   => 'percent',
				'price'          => 1000,
				'deposit_amount' => 3,
			]
		);
		$this->assertSame( 50, (int) $this->validate( [ 'deposit_amount' => 50 ] )['deposit_amount'] );
		$this->assertSame( 0, (int) $this->validate( [ 'deposit_amount' => 0 ] )['deposit_amount'] );
	}

	public function test_a_small_deposit_is_fine_while_card_is_not_accepted(): void {
		$this->assertSame( 30, (int) $this->validate( [ 'deposit_amount' => 30 ] )['deposit_amount'] );
	}
}
