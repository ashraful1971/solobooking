<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Http\Controllers\OptionController;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Booking\BookingMailer;
use Techimium\SoloBooking\App\Support\EmailTemplates;
use function Techimium\SoloBooking\app;

class EmailContentTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();
		$this->setOption( 'business_timezone', 'UTC' );
		$this->setOption( 'business_name', 'Sunny Studio' );
		$this->captureMail();
	}

	private function booking( string $name = 'Ana' ): Booking {
		$type  = $this->createBookingType( array( 'name' => 'Haircut', 'price' => 0 ) );
		$start = gmdate( 'Y-m-d H:i:s', time() + 2 * DAY_IN_SECONDS );
		$end   = gmdate( 'Y-m-d H:i:s', time() + 2 * DAY_IN_SECONDS + HOUR_IN_SECONDS );

		return Booking::create(
			array(
				'booking_type_id' => $type->id,
				'name'            => $name,
				'phone'           => '1',
				'email'           => 'ana@example.com',
				'start_local'     => $start,
				'end_local'       => $end,
				'start_utc'       => $start,
				'end_utc'         => $end,
				'business_tz'     => 'UTC',
				'status'          => BookingStatus::APPROVED,
			)
		);
	}

	private function mailer(): BookingMailer {
		return app( BookingMailer::class );
	}

	private function sent(): array {
		return $this->mailTo( 'ana@example.com' )[0];
	}

	public function test_custom_subject_and_message_replace_the_defaults(): void {
		$this->setOption( 'email_confirmation_subject', 'See you soon, {customer_name}' );
		$this->setOption( 'email_confirmation_message', "Bring cash for {service}.\nAt {business_name}." );

		$this->mailer()->notifyCustomerOnly( $this->booking() );

		$mail = $this->sent();
		$this->assertSame( 'See you soon, Ana', $mail['subject'] );
		$this->assertStringContainsString( 'Bring cash for Haircut.<br />', $mail['message'] );
		$this->assertStringContainsString( 'At Sunny Studio.', $mail['message'] );
		$this->assertStringNotContainsString( 'Your booking has been received', $mail['message'] );
	}

	public function test_empty_values_use_the_default_text_for_every_email(): void {
		$booking = $this->booking();
		$mailer  = $this->mailer();
		$cases   = array(
			array( fn() => $mailer->notifyCustomerOnly( $booking ), 'Your booking is confirmed', 'Your booking has been received' ),
			array( fn() => $mailer->sendReminder( $booking ), 'Reminder: your upcoming booking', 'friendly reminder' ),
			array( fn() => $mailer->sendRescheduled( $booking ), 'Your booking has a new time', 'moved to a new time' ),
			array( fn() => $mailer->sendCancelled( $booking, false ), 'Your booking has been cancelled', 'Here is what was booked' ),
		);

		foreach ( $cases as $i => $case ) {
			$this->sentMail = array();
			$case[0]();
			$mail = $this->sent();
			$this->assertSame( $case[1], $mail['subject'] );
			$this->assertStringContainsString( 'Hi Ana,', $mail['message'] );
			$this->assertStringContainsString( $case[2], $mail['message'], "case $i" );
		}
	}

	public function test_custom_content_applies_to_reminder_reschedule_and_cancellation(): void {
		$booking = $this->booking();

		foreach ( array( 'reminder', 'reschedule', 'cancellation' ) as $kind ) {
			$this->setOption( "email_{$kind}_subject", "{$kind} for {service}" );
			$this->setOption( "email_{$kind}_message", "Custom {$kind} at {date_time}" );
		}

		$this->mailer()->sendReminder( $booking );
		$this->mailer()->sendRescheduled( $booking );
		$this->mailer()->sendCancelled( $booking, false );

		$subjects = array_column( $this->mailTo( 'ana@example.com' ), 'subject' );
		$this->assertSame( array( 'reminder for Haircut', 'reschedule for Haircut', 'cancellation for Haircut' ), $subjects );
		$this->assertStringContainsString( 'Custom reminder at ' . wp_date( get_option( 'date_format' ), strtotime( $booking->start_utc . ' UTC' ), new \DateTimeZone( 'UTC' ) ), $this->mailTo( 'ana@example.com' )[0]['message'] );
	}

	public function test_html_in_the_message_and_customer_name_is_escaped(): void {
		$this->setOption( 'email_confirmation_message', '<script>alert(1)</script> hello {customer_name}' );

		$this->mailer()->notifyCustomerOnly( $this->booking( '<script>x</script>' ) );

		$message = $this->sent()['message'];
		$this->assertStringNotContainsString( '<script', $message );
		$this->assertStringContainsString( '&lt;script&gt;alert(1)&lt;/script&gt; hello &lt;script&gt;x&lt;/script&gt;', $message );
	}

	public function test_saving_sanitizes_and_limits_email_content(): void {
		app( OptionController::class )->store(
			$this->request(
				array(
					'email_reminder_subject' => "<b>Hello</b>\nthere " . str_repeat( 'a', 300 ),
					'email_reminder_message' => "<b>Line one</b>\nLine two " . str_repeat( 'b', 2100 ),
					'email_unknown_subject'  => 'nope',
				)
			)
		);

		$subject = Option::get( 'email_reminder_subject' );
		$message = Option::get( 'email_reminder_message' );
		$this->assertSame( 200, strlen( $subject ) );
		$this->assertStringStartsWith( 'Hello there ', $subject );
		$this->assertStringStartsWith( "Line one\nLine two ", $message );
		$this->assertSame( 2000, strlen( $message ) );
		$this->assertNull( Option::get( 'email_unknown_subject' ) );
	}

	public function test_options_response_exposes_the_defaults(): void {
		$data = app( OptionController::class )->index( $this->request( array() ) )->get_data();

		$this->assertSame( 'Your booking is confirmed', $data['email_defaults']['confirmation']['subject'] );
		$this->assertArrayHasKey( 'message', $data['email_defaults']['cancellation'] );
	}

	public function test_options_response_lists_the_placeholders_the_mailer_fills(): void {
		$data = app( OptionController::class )->index( $this->request( array() ) )->get_data();
		$this->assertSame( EmailTemplates::PLACEHOLDERS, $data['email_placeholders'] );

		$method = new \ReflectionMethod( BookingMailer::class, 'placeholders' );
		$method->setAccessible( true );
		$filled = $method->invoke( $this->mailer(), $this->booking(), 'Haircut' );

		$this->assertSame( EmailTemplates::PLACEHOLDERS, array_keys( $filled ) );
	}
}
