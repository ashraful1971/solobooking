<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Exception;
use RuntimeException;
use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\ApiExceptionHandler;
use Techimium\SoloBooking\Core\QueryBuilder;

class ApiExceptionHandlerTest extends IntegrationTestCase {

	public function test_validation_message_is_exposed_with_422(): void {
		$response = ApiExceptionHandler::get_response( new ValidationException( 'Name is required.' ) );

		$this->assertSame( 422, $response->get_status() );
		$this->assertSame( 'Name is required.', $response->get_data()['message'] );
	}

	public function test_deliberate_4xx_message_is_exposed(): void {
		$response = ApiExceptionHandler::get_response( new Exception( 'This time slot is already booked.', 409 ) );

		$this->assertSame( 409, $response->get_status() );
		$this->assertSame( 'This time slot is already booked.', $response->get_data()['message'] );
	}

	public function test_database_errors_are_not_leaked(): void {
		global $wpdb;
		$wpdb->suppress_errors( true );
		$this->setExpectedIncorrectUsage( 'wpdb::prepare' );

		try {
			QueryBuilder::raw( 'SELECT * FROM table_that_does_not_exist' );
			$this->fail( 'Expected a database error.' );
		} catch ( Exception $e ) {
			$this->assertStringContainsString( 'table_that_does_not_exist', $e->getMessage() );
			$response = ApiExceptionHandler::get_response( $e );
		} finally {
			$wpdb->suppress_errors( false );
		}

		$this->assertSame( 500, $response->get_status() );
		$this->assertStringNotContainsString( 'table_that_does_not_exist', wp_json_encode( $response->get_data() ) );
	}

	public function test_unexpected_exceptions_get_a_generic_500_even_with_an_http_looking_code(): void {
		$response = ApiExceptionHandler::get_response( new RuntimeException( 'secret internals', 500 ) );

		$this->assertSame( 500, $response->get_status() );
		$this->assertStringNotContainsString( 'secret', wp_json_encode( $response->get_data() ) );
	}

	public function test_stripe_sdk_errors_are_not_leaked_even_with_a_4xx_code(): void {
		$response = ApiExceptionHandler::get_response( new \Stripe\Exception\AuthenticationException( 'Invalid API Key provided: sk_live_***', 401 ) );

		$this->assertSame( 500, $response->get_status() );
		$this->assertStringNotContainsString( 'sk_live', wp_json_encode( $response->get_data() ) );
	}

	public function test_lock_timeout_message_is_still_shown(): void {
		$response = ApiExceptionHandler::get_response( new RuntimeException( 'The server is busy. Please try again.', 503 ) );

		$this->assertSame( 503, $response->get_status() );
		$this->assertSame( 'The server is busy. Please try again.', $response->get_data()['message'] );
	}
}
