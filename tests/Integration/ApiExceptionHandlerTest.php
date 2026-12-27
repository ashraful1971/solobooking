<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Exception;
use RuntimeException;
use Techimium\SoloBooking\App\Exceptions\PaymentGatewayException;
use Techimium\SoloBooking\Core\Database\QueryBuilder;
use Techimium\SoloBooking\Core\Exceptions\ApiExceptionHandler;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;

class ApiExceptionHandlerTest extends IntegrationTestCase {

	public function test_validation_message_is_exposed_with_422(): void {
		$response = ApiExceptionHandler::getResponse( new ValidationException( 'Name is required.' ) );

		$this->assertSame( 422, $response->get_status() );
		$this->assertSame( 'Name is required.', $response->get_data()['message'] );
	}

	public function test_deliberate_4xx_message_is_exposed(): void {
		$response = ApiExceptionHandler::getResponse( new Exception( 'This time slot is already booked.', 409 ) );

		$this->assertSame( 409, $response->get_status() );
		$this->assertSame( 'This time slot is already booked.', $response->get_data()['message'] );
	}

	public function test_database_errors_are_not_leaked(): void {
		global $wpdb;
		$wpdb->suppress_errors( true );

		try {
			QueryBuilder::raw( 'SELECT * FROM table_that_does_not_exist' );
			$this->fail( 'Expected a database error.' );
		} catch ( Exception $e ) {
			$this->assertStringContainsString( 'table_that_does_not_exist', $e->getMessage() );
			$response = ApiExceptionHandler::getResponse( $e );
		} finally {
			$wpdb->suppress_errors( false );
		}

		$this->assertSame( 500, $response->get_status() );
		$this->assertStringNotContainsString( 'table_that_does_not_exist', wp_json_encode( $response->get_data() ) );
	}

	public function test_unexpected_exceptions_get_a_generic_500_even_with_an_http_looking_code(): void {
		$response = ApiExceptionHandler::getResponse( new RuntimeException( 'secret internals', 500 ) );

		$this->assertSame( 500, $response->get_status() );
		$this->assertStringNotContainsString( 'secret', wp_json_encode( $response->get_data() ) );
	}

	public function test_payment_gateway_errors_are_not_leaked_even_with_a_4xx_status(): void {
		$response = ApiExceptionHandler::getResponse( new PaymentGatewayException( 'Invalid API Key provided: sk_live_***', 401 ) );

		$this->assertSame( 500, $response->get_status() );
		$this->assertStringNotContainsString( 'sk_live', wp_json_encode( $response->get_data() ) );
	}

	public function test_lock_timeout_message_is_still_shown(): void {
		$response = ApiExceptionHandler::getResponse( new RuntimeException( 'The server is busy. Please try again.', 503 ) );

		$this->assertSame( 503, $response->get_status() );
		$this->assertSame( 'The server is busy. Please try again.', $response->get_data()['message'] );
	}

	public function test_apostrophes_in_an_exception_message_reach_the_rest_json_unencoded(): void {
		$this->actAsAdmin();
		$filter = static function ( $translation, $text ) {
			return $text === 'A percentage deposit must be between 0 and 100.' ? "A deposit can't exceed 100%." : $translation;
		};
		add_filter( 'gettext', $filter, 10, 2 );

		try {
			$response = $this->dispatch(
				'POST',
				'/booking_types',
				[
					'name'           => 'Cut',
					'duration'       => 30,
					'price'          => 5000,
					'deposit_type'   => 'percent',
					'deposit_amount' => 150,
				]
			);
		} finally {
			remove_filter( 'gettext', $filter, 10 );
		}

		$this->assertSame( 422, $response->get_status() );
		$this->assertSame( "A deposit can't exceed 100%.", $response->get_data()['message'] );
	}
}
