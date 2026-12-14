<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\Shortcodes\BookingForm;

class BookingFormBlockTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();

		if ( ! file_exists( SOLO_BOOKING_PLUGIN_PATH . 'build/frontend.asset.php' ) ) {
			$this->markTestSkipped( 'Frontend build is not present.' );
		}
	}

	public function test_the_block_is_registered_as_a_dynamic_block(): void {
		$block = \WP_Block_Type_Registry::get_instance()->get_registered( 'solo-booking/booking-form' );

		$this->assertNotNull( $block );
		$this->assertTrue( $block->is_dynamic() );
	}

	public function test_the_block_renders_exactly_what_the_shortcode_renders(): void {
		$shortcode = ( new BookingForm() )->callback( array() );

		$this->assertSame( '<div id="solo-booking"></div>', $shortcode );
		$this->assertSame( $shortcode, render_block( array( 'blockName' => 'solo-booking/booking-form', 'attrs' => array(), 'innerBlocks' => array(), 'innerHTML' => '', 'innerContent' => array() ) ) );
		$this->assertTrue( wp_script_is( 'solo-booking-frontend-script', 'enqueued' ) );
	}
}
