<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\Shortcodes\BookingForm;

class BookingFormFlagsTest extends IntegrationTestCase {

	private function localizedData(): string {
		( new BookingForm() )->callback( array() );

		return (string) wp_scripts()->get_inline_script_data( 'solo-booking-frontend-script', 'before' );
	}

	public function set_up() {
		parent::set_up();

		if ( ! file_exists( SOLO_BOOKING_PLUGIN_PATH . 'build/frontend.asset.php' ) ) {
			$this->markTestSkipped( 'Frontend build is not present.' );
		}
	}

	public function test_flags_default_to_cash_only(): void {
		$data = $this->localizedData();

		$this->assertStringContainsString( 'soloBooking.accept_cash = true;', $data );
		$this->assertStringContainsString( 'soloBooking.accept_card = false;', $data );
	}

	public function test_flags_follow_the_settings(): void {
		$this->setOption( 'accept_cash', '0' );
		$this->setOption( 'stripe_publishable_key', 'pk_test_x' );
		$this->setOption( 'stripe_secret_key', 'sk_test_x' );
		$this->setOption( 'stripe_webhook_secret', 'whsec_x' );

		$data = $this->localizedData();

		$this->assertStringContainsString( 'soloBooking.accept_cash = false;', $data );
		$this->assertStringContainsString( 'soloBooking.accept_card = true;', $data );
	}
}
