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

	private function design(): string {
		( new BookingForm() )->callback( array() );
		preg_match( '/"design":"([a-z]+)"/', (string) wp_scripts()->get_data( 'solo-booking-frontend-script', 'data' ), $match );

		return $match[1] ?? '';
	}

	public function tear_down() {
		unset( $_GET['sb_design_preview'] );
		wp_scripts()->remove( 'solo-booking-frontend-script' );
		parent::tear_down();
	}

	public function test_design_defaults_to_coast_and_follows_the_option(): void {
		$this->assertSame( 'coast', $this->design() );

		$this->setOption( 'form_design', 'bloom' );
		$this->assertSame( 'bloom', ( new BookingForm() )->design() );

		$this->setOption( 'form_design', 'retro' );
		$this->assertSame( 'coast', ( new BookingForm() )->design() );
	}

	public function test_only_administrators_can_preview_an_unsaved_design(): void {
		$this->setOption( 'form_design', 'bloom' );
		$_GET['sb_design_preview'] = 'Tempo';

		wp_set_current_user( 0 );
		$this->assertSame( 'bloom', ( new BookingForm() )->design() );

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );
		$this->assertSame( 'bloom', ( new BookingForm() )->design() );

		$this->actAsAdmin();
		$this->assertSame( 'tempo', $this->design() );

		$_GET['sb_design_preview'] = 'retro';
		$this->assertSame( 'bloom', ( new BookingForm() )->design() );
		$this->assertSame( 'bloom', \Techimium\SoloBooking\App\Models\Option::get( 'form_design' ) );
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
