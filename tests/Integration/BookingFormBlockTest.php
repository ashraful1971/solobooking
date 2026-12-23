<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Hooks\Actions\RegisterBlocks;
use Techimium\SoloBooking\App\Services\Settings\BookingPage;
use Techimium\SoloBooking\App\Shortcodes\BookingForm;

class BookingFormBlockTest extends IntegrationTestCase {

	public function set_up() {
		parent::set_up();

		if ( ! file_exists( SOLO_BOOKING_PLUGIN_PATH . 'build/frontend.asset.php' ) ) {
			$this->markTestSkipped( 'Frontend build is not present.' );
		}
	}

	public function tear_down() {
		unset( $_GET['design'], $_GET['sb_design_preview'] );
		wp_set_current_user( 0 );

		parent::tear_down();
	}

	private function block( array $attrs = array() ): string {
		return render_block(
			array(
				'blockName'    => 'solo-booking/booking-form',
				'attrs'        => $attrs,
				'innerBlocks'  => array(),
				'innerHTML'    => '',
				'innerContent' => array(),
			)
		);
	}

	private function mount( string $design ): string {
		return '<div id="solo-booking" data-design="' . $design . '"></div>';
	}

	/** The design in the last `soloBooking` config localized for the visitor form. */
	private function localizedDesign(): ?string {
		$data = (string) wp_scripts()->get_data( 'solo-booking-frontend-script', 'data' );

		return preg_match_all( '/"design":"([a-z]+)"/', $data, $matches ) ? end( $matches[1] ) : null;
	}

	public function test_the_block_is_registered_as_a_dynamic_block_with_an_optional_design(): void {
		$block = \WP_Block_Type_Registry::get_instance()->get_registered( 'solo-booking/booking-form' );

		$this->assertNotNull( $block );
		$this->assertTrue( $block->is_dynamic() );
		$this->assertSame( array( 'coast', 'bloom', 'tempo' ), $block->attributes['design']['enum'] );
		$this->assertArrayNotHasKey( 'default', $block->attributes['design'] );
	}

	public function test_the_block_renders_exactly_what_the_shortcode_renders(): void {
		$shortcode = ( new BookingForm() )->callback( '' );

		$this->assertSame( $this->mount( 'coast' ), $shortcode );
		$this->assertSame( $shortcode, $this->block() );
		$this->assertSame( do_shortcode( '[solo-booking design="tempo"]' ), $this->block( array( 'design' => 'tempo' ) ) );
		$this->assertTrue( wp_script_is( 'solo-booking-frontend-script', 'enqueued' ) );
	}

	public function test_an_absent_attribute_follows_the_site_design(): void {
		$this->setOption( 'form_design', 'bloom' );

		$this->assertSame( $this->mount( 'bloom' ), $this->block() );
		$this->assertSame( 'bloom', $this->localizedDesign() );
	}

	public function test_an_override_wins_over_the_site_design(): void {
		$this->setOption( 'form_design', 'bloom' );

		$this->assertSame( $this->mount( 'tempo' ), $this->block( array( 'design' => 'tempo' ) ) );
		$this->assertSame( 'tempo', $this->localizedDesign() );
		$this->assertSame( $this->mount( 'coast' ), do_shortcode( '[solo-booking design=" Coast "]' ) );
	}

	public function test_an_invalid_override_falls_back_silently(): void {
		$this->setOption( 'form_design', 'tempo' );

		foreach ( array( 'neon', 7, array( 'bloom' ), '' ) as $bad ) {
			$this->assertSame( $this->mount( 'tempo' ), ( new BookingForm() )->callback( array( 'design' => $bad ) ) );
		}
		$this->assertSame( $this->mount( 'tempo' ), do_shortcode( '[solo-booking design="<script>"]' ) );
	}

	public function test_a_corrupt_stored_design_falls_back_to_coast_but_keeps_an_override(): void {
		$this->setOption( 'form_design', 'neon' );

		$this->assertSame( $this->mount( 'coast' ), $this->block() );
		$this->assertSame( $this->mount( 'bloom' ), $this->block( array( 'design' => 'bloom' ) ) );
		$this->assertSame( $this->mount( 'bloom' ), do_shortcode( '[solo-booking design="BLOOM"]' ) );
	}

	public function test_visitors_cannot_pick_a_design_from_the_url(): void {
		$_GET['design']            = 'bloom';
		$_GET['sb_design_preview'] = 'bloom';

		$this->assertSame( $this->mount( 'coast' ), $this->block() );
	}

	public function test_legacy_and_attributed_blocks_are_both_found_as_the_booking_page(): void {
		foreach ( array( '<!-- wp:solo-booking/booking-form /-->', '<!-- wp:solo-booking/booking-form {"design":"bloom"} /-->' ) as $content ) {
			$this->setOption( BookingPage::OPTION, '0' );
			$id = self::factory()->post->create(
				array(
					'post_type'    => 'page',
					'post_status'  => 'publish',
					'post_content' => $content,
				)
			);

			$this->assertSame( $id, ( new BookingPage() )->current()->ID ?? null, $content );
			wp_delete_post( $id, true );
		}
	}

	public function test_the_editor_gets_the_site_design_and_settings_link_only(): void {
		$this->setOption( 'form_design', 'tempo' );
		$block  = \WP_Block_Type_Registry::get_instance()->get_registered( 'solo-booking/booking-form' );
		$handle = $block->editor_script_handles[0];

		( new RegisterBlocks() )->localizeEditor( $handle );
		$data = (string) wp_scripts()->get_data( $handle, 'data' );

		$this->assertStringContainsString( 'var soloBookingBlock', $data );
		$this->assertStringContainsString( '"siteDesign":"tempo"', $data );
		$this->assertStringContainsString( 'page=solo-booking#/settings/booking-form', $data );
		$this->assertStringNotContainsString( 'nonce', $data );
	}
}
