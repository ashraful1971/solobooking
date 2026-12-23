<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Support\Ics;

class IcsTest extends TestCase {

	private function booking(): object {
		return (object) array(
			'id'        => 42,
			'name'      => 'Jane Doe',
			'start_utc' => '2026-06-20 14:30:00',
			'end_utc'   => '2026-06-20 15:00:00',
		);
	}

	public function test_it_builds_a_valid_vevent(): void {
		$ics = Ics::forBooking( $this->booking(), 'Haircut', 'Acme Salon', 'acme.test', 'owner@acme.test' );

		$this->assertStringContainsString( "BEGIN:VCALENDAR\r\n", $ics );
		$this->assertStringContainsString( 'BEGIN:VEVENT', $ics );
		$this->assertStringContainsString( 'UID:sb-42@acme.test', $ics );
		$this->assertStringContainsString( 'DTSTART:20260620T143000Z', $ics );
		$this->assertStringContainsString( 'DTEND:20260620T150000Z', $ics );
		$this->assertStringContainsString( 'SUMMARY:Haircut - Acme Salon', $ics );
		$this->assertStringContainsString( 'ORGANIZER;CN=Acme Salon:mailto:owner@acme.test', $ics );
		$this->assertStringContainsString( "END:VCALENDAR\r\n", $ics );
	}

	public function test_it_escapes_commas_and_semicolons(): void {
		$ics = Ics::forBooking( $this->booking(), 'Cut, Color; Style', 'Acme', 'h', 'o@h' );

		$this->assertStringContainsString( 'SUMMARY:Cut\\, Color\\; Style - Acme', $ics );
	}

	public function test_it_uses_crlf_line_endings_only(): void {
		$ics = Ics::forBooking( $this->booking(), '', '', 'h', 'o@h' );

		// No line-feed should ever appear without a preceding carriage return.
		$this->assertSame( 0, preg_match( '/[^\r]\n/', $ics ) );
	}

	public function test_summary_falls_back_when_service_missing(): void {
		$ics = Ics::forBooking( $this->booking(), '', 'Acme', 'h', 'o@h' );

		$this->assertStringContainsString( 'SUMMARY:Booking - Acme', $ics );
	}

	public function test_description_is_the_given_text_with_line_breaks_escaped(): void {
		$ics = Ics::forBooking( $this->booking(), 'Haircut', 'Acme', 'h', 'o@h', "Booking for Jane; Acme\r\nBring ID" );

		$this->assertStringContainsString( 'DESCRIPTION:Booking for Jane\\; Acme\\nBring ID', $ics );
		$this->assertSame( 0, preg_match( '/[^\r]\n/', $ics ) );
	}

	public function test_no_description_line_when_none_is_given(): void {
		$this->assertStringNotContainsString( 'DESCRIPTION', Ics::forBooking( $this->booking(), 'Haircut', 'Acme', 'h', 'o@h' ) );
	}
}
