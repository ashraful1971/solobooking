<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\QuestionType;
use Techimium\SoloBooking\App\Hooks\Actions\RegisterPrivacyHooks;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Support\Questions;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;

class ServiceQuestionsTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->captureMail();
	}

	private function questions(): array {
		return [
			[
				'id'       => 'carsize1',
				'type'     => QuestionType::SELECT,
				'label'    => 'Car size',
				'required' => true,
				'options'  => [ 'Small', 'Medium', 'Large' ],
			],
			[
				'id'       => 'notes123',
				'type'     => QuestionType::TEXTAREA,
				'label'    => 'Anything else?',
				'required' => false,
				'options'  => [],
			],
			[
				'id'       => 'first123',
				'type'     => QuestionType::CHECKBOX,
				'label'    => 'First visit',
				'required' => false,
				'options'  => [],
			],
		];
	}

	private function service(): BookingType {
		return $this->createBookingType(
			[
				'price'          => 0,
				'deposit_amount' => 0,
				'questions'      => $this->questions(),
			]
		);
	}

	private function book( BookingType $type, array $answers, string $time = '10:00:00-11:00:00' ) {
		return $this->dispatch( 'POST', '/bookings/book', $this->publicPayload( $type, $time, [ 'answers' => $answers ] ), $this->publicNonce() );
	}

	public function test_saving_a_service_keeps_order_assigns_ids_and_cleans_options(): void {
		$this->actAsAdmin();
		$response = $this->dispatch(
			'POST',
			'/booking_types',
			[
				'name'      => 'Wash',
				'duration'  => 30,
				'questions' => [
					[
						'type'     => QuestionType::SELECT,
						'label'    => ' Car size ',
						'required' => true,
						'options'  => [ 'Small', ' ', 'Small', 'Large' ],
					],
					[
						'type'    => QuestionType::TEXT,
						'label'   => 'Plate',
						'options' => [ 'dropped' ],
					],
				],
			]
		);

		$this->assertSame( 201, $response->get_status() );
		$questions = $response->get_data()['data']['questions'];
		$this->assertSame( [ 'Car size', 'Plate' ], array_column( $questions, 'label' ) );
		$this->assertSame( [ 'Small', 'Large' ], $questions[0]['options'] );
		$this->assertSame( [], $questions[1]['options'] );
		$this->assertTrue( $questions[0]['required'] );
		$this->assertMatchesRegularExpression( '/^[a-z0-9]{6,12}$/', $questions[0]['id'] );
		$this->assertNotSame( $questions[0]['id'], $questions[1]['id'] );
	}

	public function test_ids_survive_renaming_and_reordering(): void {
		$questions = Questions::normalise( $this->questions() );
		$renamed   = Questions::normalise(
			[
				$questions[1],
				array_merge( $questions[0], [ 'label' => 'Vehicle size' ] ),
			]
		);

		$this->assertSame( [ 'notes123', 'carsize1' ], array_column( $renamed, 'id' ) );
	}

	/**
	 * @dataProvider invalidQuestions
	 */
	public function test_incomplete_questions_are_refused( array $question ): void {
		$this->expectException( ValidationException::class );
		Questions::normalise( [ $question ] );
	}

	public function invalidQuestions(): array {
		return [
			'empty label'          => [ [ 'type' => QuestionType::TEXT, 'label' => ' ' ] ],
			'unknown type'         => [ [ 'type' => 'date', 'label' => 'When' ] ],
			'dropdown, no options' => [ [ 'type' => QuestionType::SELECT, 'label' => 'Size', 'options' => [ ' ' ] ] ],
		];
	}

	public function test_a_refused_service_save_changes_nothing(): void {
		$type = $this->service();
		$this->actAsAdmin();

		$response = $this->dispatch(
			'PUT',
			"/booking_types/{$type->id}",
			[
				'name'      => 'Consultation',
				'duration'  => 60,
				'questions' => [ [ 'type' => QuestionType::TEXT, 'label' => '' ] ],
			]
		);

		$this->assertSame( 422, $response->get_status() );
		$this->assertSame( 'Car size', BookingType::findOrFail( $type->id )->questions[0]['label'] );
	}

	public function test_the_public_service_list_carries_the_questions(): void {
		$this->service();

		$services = $this->dispatch( 'GET', '/all_booking_types' )->get_data()['data'];

		$this->assertSame( [ 'carsize1', 'notes123', 'first123' ], array_column( $services[0]['questions'], 'id' ) );
	}

	public function test_a_visitor_booking_stores_the_snapshot_in_question_order(): void {
		$type = $this->service();

		$response = $this->book(
			$type,
			[
				'first123' => 'yes',
				'carsize1' => 'Medium',
				'notes123' => "Roof box\nand bike rack",
				'unknown1' => 'dropped',
			]
		);

		$this->assertSame( 201, $response->get_status() );
		$booking = Booking::findOrFail( $response->get_data()['data']['booking_id'] );
		$this->assertSame(
			[
				[
					'id'    => 'carsize1',
					'type'  => QuestionType::SELECT,
					'label' => 'Car size',
					'value' => 'Medium',
				],
				[
					'id'    => 'notes123',
					'type'  => QuestionType::TEXTAREA,
					'label' => 'Anything else?',
					'value' => "Roof box\nand bike rack",
				],
				[
					'id'    => 'first123',
					'type'  => QuestionType::CHECKBOX,
					'label' => 'First visit',
					'value' => QuestionType::CHECKED,
				],
			],
			$booking->answers
		);
	}

	public function test_blank_optional_answers_are_left_out(): void {
		$type = $this->service();

		$response = $this->book(
			$type,
			[
				'carsize1' => 'Small',
				'notes123' => ' ',
				'first123' => '',
			]
		);

		$booking = Booking::findOrFail( $response->get_data()['data']['booking_id'] );
		$this->assertSame( [ 'carsize1' ], array_column( $booking->answers, 'id' ) );
	}

	public function test_a_missing_required_answer_is_refused_by_question_id(): void {
		$type = $this->service();

		$response = $this->book( $type, [ 'notes123' => 'Hi' ] );

		$this->assertSame( 422, $response->get_status() );
		$this->assertSame( [ 'answers.carsize1' => 'This field is required.' ], $response->get_data()['errors'] );
		$this->assertSame( 0, Booking::query()->count() );
	}

	public function test_a_forged_dropdown_value_is_refused(): void {
		$response = $this->book( $this->service(), [ 'carsize1' => 'Huge' ] );

		$this->assertSame( 422, $response->get_status() );
		$this->assertArrayHasKey( 'answers.carsize1', $response->get_data()['errors'] );
	}

	public function test_answers_over_their_cap_are_refused(): void {
		$response = $this->book(
			$this->service(),
			[
				'carsize1' => 'Small',
				'notes123' => str_repeat( 'a', 2001 ),
			]
		);

		$this->assertSame( 422, $response->get_status() );
		$this->assertArrayHasKey( 'answers.notes123', $response->get_data()['errors'] );
	}

	public function test_a_required_checkbox_must_be_ticked(): void {
		$type = $this->createBookingType(
			[
				'price'          => 0,
				'deposit_amount' => 0,
				'questions'      => [
					[
						'id'       => 'agree123',
						'type'     => QuestionType::CHECKBOX,
						'label'    => 'I agree',
						'required' => true,
					],
				],
			]
		);

		$this->assertSame( 422, $this->book( $type, [ 'agree123' => '' ] )->get_status() );
		$this->assertSame( 201, $this->book( $type, [ 'agree123' => 'yes' ] )->get_status() );
	}

	public function test_renaming_or_deleting_a_question_keeps_old_answers(): void {
		$type    = $this->service();
		$id      = $this->book( $type, [ 'carsize1' => 'Medium' ] )->get_data()['data']['booking_id'];
		$changed = $this->questions();

		$changed[0]['label'] = 'Vehicle size';
		$type->update( [ 'questions' => $changed ] );
		$this->assertSame( 'Car size', Booking::findOrFail( $id )->answers[0]['label'] );

		$type->update( [ 'questions' => [] ] );
		$this->assertSame( 'Medium', Booking::findOrFail( $id )->answers[0]['value'] );
	}

	public function test_an_admin_booking_checks_and_stores_answers(): void {
		$type    = $this->service();
		$payload = [
			'booking_type_id' => $type->id,
			'name'            => 'Walk-in',
			'phone'           => '555',
			'email'           => 'walkin@example.com',
			'date'            => $this->futureDate(),
			'start_time'      => '10:00:00-11:00:00',
		];
		$this->actAsAdmin();

		$refused = $this->dispatch( 'POST', '/bookings', $payload );
		$this->assertSame( 422, $refused->get_status() );
		$this->assertArrayHasKey( 'answers.carsize1', $refused->get_data()['errors'] );

		$created = $this->dispatch( 'POST', '/bookings', array_merge( $payload, [ 'answers' => [ 'carsize1' => 'Large' ] ] ) );
		$this->assertSame( 201, $created->get_status() );
		$this->assertSame( 'Large', $created->get_data()['data']['answers'][0]['value'] );
	}

	public function test_an_admin_edit_updates_answers_and_keeps_those_of_removed_questions(): void {
		$type    = $this->service();
		$booking = $this->bookAsAdmin(
			[
				'booking_type_id' => $type->id,
				'name'            => 'Walk-in',
				'phone'           => '555',
				'email'           => 'walkin@example.com',
				'date'            => $this->futureDate(),
				'start_time'      => '10:00:00-11:00:00',
				'answers'         => [
					'carsize1' => 'Small',
					'first123' => 'yes',
				],
			]
		);
		$type->update( [ 'questions' => array_slice( $this->questions(), 0, 2 ) ] );

		$edited = $this->editAsAdmin(
			$booking->id,
			[
				'booking_type_id' => $type->id,
				'name'            => 'Walk-in',
				'phone'           => '555',
				'email'           => 'walkin@example.com',
				'date'            => $this->futureDate(),
				'start_time'      => '10:00:00-11:00:00',
				'answers'         => [ 'carsize1' => 'Large' ],
			]
		);

		$this->assertSame( [ 'Large', QuestionType::CHECKED ], array_column( $edited->answers, 'value' ) );
	}

	public function test_an_admin_edit_without_answers_leaves_them(): void {
		$type    = $this->service();
		$booking = $this->storeBooking(
			[
				'booking_type_id' => $type->id,
				'name'            => 'Kept',
				'phone'           => '555',
				'email'           => 'kept@example.com',
				'start_local'     => $this->futureDate() . ' 10:00:00',
				'end_local'       => $this->futureDate() . ' 11:00:00',
				'start_utc'       => $this->futureDate() . ' 10:00:00',
				'end_utc'         => $this->futureDate() . ' 11:00:00',
				'answers'         => [
					[
						'id'    => 'carsize1',
						'type'  => QuestionType::SELECT,
						'label' => 'Car size',
						'value' => 'Small',
					],
				],
			]
		);

		$edited = $this->editAsAdmin(
			$booking->id,
			[
				'booking_type_id' => $type->id,
				'name'            => 'Kept',
				'phone'           => '555',
				'email'           => 'kept@example.com',
				'date'            => $this->futureDate(),
				'start_time'      => '10:00:00-11:00:00',
			]
		);

		$this->assertSame( 'Small', $edited->answers[0]['value'] );
	}

	public function test_the_csv_has_a_formula_safe_answers_column(): void {
		$type = $this->service();
		$this->book(
			$type,
			[
				'carsize1' => 'Small',
				'notes123' => '=SUM(A1)',
				'first123' => 'yes',
			]
		);
		$this->actAsAdmin();

		$csv = $this->dispatch( 'GET', '/bookings/export' )->get_data()['data']['csv'];
		$row = str_getcsv( explode( "\r\n", substr( $csv, 3 ) )[1] );

		$this->assertSame( 'Answers', str_getcsv( explode( "\r\n", substr( $csv, 3 ) )[0] )[16] );
		$this->assertSame( 'Car size: Small; Anything else?: =SUM(A1); First visit: Yes', $row[16] );

		$this->book( $this->createBookingType( [ 'price' => 0, 'deposit_amount' => 0, 'questions' => [ [ 'id' => 'formula1', 'type' => 'text', 'label' => '=X' ] ] ] ), [ 'formula1' => 'a' ], '13:00:00-14:00:00' );
		$this->assertStringContainsString( "\"'=X: a\"", $this->dispatch( 'GET', '/bookings/export' )->get_data()['data']['csv'] );
	}

	public function test_the_owner_email_lists_the_answers(): void {
		$this->book( $this->service(), [ 'carsize1' => 'Medium' ] );

		$mail = $this->mailTo( (string) get_option( 'admin_email' ) );

		$this->assertNotEmpty( $mail );
		$this->assertStringContainsString( 'Car size', $mail[0]['message'] );
		$this->assertStringContainsString( 'Medium', $mail[0]['message'] );
	}

	public function test_privacy_export_includes_answers_and_erase_clears_them(): void {
		$id      = $this->book( $this->service(), [ 'carsize1' => 'Medium' ] )->get_data()['data']['booking_id'];
		$privacy = new RegisterPrivacyHooks();

		$exported = $privacy->exportData( 'jane@example.com' )['data'][0]['data'];
		$this->assertContains(
			[
				'name'  => 'Car size',
				'value' => 'Medium',
			],
			$exported
		);

		$privacy->eraseData( 'jane@example.com' );
		$this->assertNull( Booking::findOrFail( $id )->answers );
	}

	public function test_bookings_without_answers_return_an_empty_list(): void {
		$type = $this->createBookingType(
			[
				'price'          => 0,
				'deposit_amount' => 0,
			]
		);
		$id   = $this->book( $type, [] )->get_data()['data']['booking_id'];
		$this->actAsAdmin();

		$this->assertSame( [], $this->dispatch( 'GET', "/bookings/{$id}" )->get_data()['data']['answers'] );
		$this->assertSame( [], $this->dispatch( 'GET', '/all_booking_types' )->get_data()['data'][0]['questions'] );
	}
}
