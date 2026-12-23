<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Http\Controllers\OptionController;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\Exceptions\ModelNotFoundException;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use function Techimium\SoloBooking\app;

class OptionsTest extends IntegrationTestCase {

	private function store( array $body ): void {
		app( OptionController::class )->store( $this->request( $body ) );
	}

	public function test_options_are_loaded_once_per_request(): void {
		global $wpdb;
		$this->setOption( 'currency', 'EUR' );
		$this->setOption( 'min_notice', '2' );
		Option::written();

		$before = $wpdb->num_queries;
		Option::get( 'currency' );
		Option::get( 'min_notice' );
		Option::get( 'missing' );
		Option::get( 'currency' );

		$this->assertSame( 1, $wpdb->num_queries - $before );
	}

	public function test_a_write_invalidates_the_cached_options(): void {
		$this->setOption( 'currency', 'EUR' );
		$this->assertSame( 'EUR', Option::get( 'currency' ) );

		Option::set( 'currency', 'GBP' );
		$this->assertSame( 'GBP', Option::get( 'currency' ) );

		Option::query()->where( 'name', 'currency' )->delete();
		$this->assertNull( Option::get( 'currency' ) );
	}

	public function test_set_updates_an_existing_row_instead_of_adding_one(): void {
		Option::set( 'currency', 'EUR' );
		Option::set( 'currency', 'GBP' );

		$this->assertSame( 1, Option::query()->where( 'name', 'currency' )->count() );
	}

	public function test_only_listed_keys_can_be_stored(): void {
		$this->store(
			array(
				'currency'      => 'EUR',
				'evil_key'      => 'x',
				'sb_db_version' => '0',
			)
		);

		$this->assertSame( 'EUR', Option::get( 'currency' ) );
		$this->assertNull( Option::get( 'evil_key' ) );
		$this->assertFalse( Option::query()->where( 'name', 'evil_key' )->exists() );
		$this->assertFalse( Option::query()->where( 'name', 'sb_db_version' )->exists() );
	}

	public function test_values_are_sanitized_and_arrays_stored_as_json(): void {
		$this->store(
			array(
				'success_message' => '<b>Thanks</b>',
				'availability'    => array( 'monday' => array( array( 'start' => '09:00:00', 'end' => '17:00:00' ) ) ),
			)
		);

		$this->assertSame( 'Thanks', Option::get( 'success_message' ) );
		$this->assertSame( array( 'monday' => array( array( 'start' => '09:00:00', 'end' => '17:00:00' ) ) ), json_decode( Option::get( 'availability' ), true ) );
	}

	public function test_secrets_are_never_returned_and_an_empty_value_keeps_the_stored_secret(): void {
		$this->store( array( 'stripe_secret_key' => 'sk_test_123' ) );
		$this->store( array( 'stripe_secret_key' => '' ) );

		$this->assertSame( 'sk_test_123', Option::get( 'stripe_secret_key' ) );

		$data = app( OptionController::class )->index( $this->request() )->get_data();
		$byName = array_column( array_map( static fn ( $option ) => $option->toArray(), $data['data'] ), 'value', 'name' );

		$this->assertSame( '', $byName['stripe_secret_key'] );
		$this->assertTrue( $data['has_stripe_secret'] );
		$this->assertFalse( $data['has_stripe_webhook_secret'] );

		$this->store( array( 'stripe_webhook_secret' => 'whsec_1' ) );
		$this->assertTrue( app( OptionController::class )->index( $this->request() )->get_data()['has_stripe_webhook_secret'] );
	}

	public function test_a_redirect_url_must_be_a_link_on_this_site(): void {
		$this->store( array( 'redirect_url' => home_url( '/thank-you/' ) ) );
		$this->assertSame( home_url( '/thank-you/' ), Option::get( 'redirect_url' ) );

		$bad_urls = array( 'not a url', 'https://elsewhere.example/thanks', 'javascript:alert(1)', '/thank-you/' );
		foreach ( $bad_urls as $bad ) {
			try {
				$this->store(
					array(
						'success_message' => 'Changed',
						'redirect_url'    => $bad,
					)
				);
				$this->fail( "Accepted redirect URL: $bad" );
			} catch ( ValidationException $e ) {
				$this->assertStringContainsString( 'Redirect URL', $e->getMessage() );
				$this->assertStringContainsString( 'Redirect URL', $e->errors()['redirect_url'] );
			}
		}

		$this->assertSame( home_url( '/thank-you/' ), Option::get( 'redirect_url' ) );
		$this->assertNotSame( 'Changed', Option::get( 'success_message' ) );

		$this->store( array( 'redirect_url' => '' ) );
		$this->assertSame( '', Option::get( 'redirect_url' ) );
	}

	public function test_a_missing_option_is_a_404(): void {
		$this->expectException( ModelNotFoundException::class );
		app( OptionController::class )->show( $this->request( array(), array( 'id' => 99999 ) ) );
	}
}
