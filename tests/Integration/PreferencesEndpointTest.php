<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use Techimium\SoloBooking\App\Hooks\Actions\EnqueueScriptsAdmin;

class PreferencesEndpointTest extends IntegrationTestCase {

	private const DEFAULTS = array(
		'statistics'    => true,
		'coastal'       => true,
		'section_icons' => true,
		'reduce_motion' => false,
	);

	public function test_saving_one_preference_returns_the_full_set(): void {
		$this->actAsAdmin();

		$response = $this->dispatch( 'POST', '/preferences', array( 'coastal' => false ) );

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( array_merge( self::DEFAULTS, array( 'coastal' => false ) ), $response->get_data()['data'] );
		$this->assertFalse( get_user_meta( get_current_user_id(), 'sb_layout_preferences', true )['coastal'] );
	}

	public function test_later_saves_keep_earlier_changes(): void {
		$this->actAsAdmin();

		$this->dispatch( 'POST', '/preferences', array( 'coastal' => false ) );
		$data = $this->dispatch( 'POST', '/preferences', array( 'reduce_motion' => true ) )->get_data()['data'];

		$this->assertFalse( $data['coastal'] );
		$this->assertTrue( $data['reduce_motion'] );
	}

	public function test_non_boolean_value_is_rejected_and_nothing_saved(): void {
		$this->actAsAdmin();

		$response = $this->dispatch( 'POST', '/preferences', array( 'reduce_motion' => 'loud' ) );

		$this->assertSame( 422, $response->get_status() );
		$this->assertSame( '', get_user_meta( get_current_user_id(), 'sb_layout_preferences', true ) );
	}

	public function test_unknown_keys_are_ignored(): void {
		$this->actAsAdmin();

		$data = $this->dispatch(
			'POST',
			'/preferences',
			array(
				'top_bar'    => true,
				'statistics' => false,
			)
		)->get_data()['data'];

		$this->assertFalse( $data['statistics'] );
		$this->assertArrayNotHasKey( 'top_bar', $data );
		$this->assertArrayNotHasKey( 'top_bar', get_user_meta( get_current_user_id(), 'sb_layout_preferences', true ) );
	}

	public function test_preferences_are_per_user(): void {
		$this->actAsAdmin();
		$this->dispatch( 'POST', '/preferences', array( 'reduce_motion' => true ) );

		$this->actAsAdmin();
		$data = $this->dispatch( 'POST', '/preferences', array() )->get_data()['data'];

		$this->assertSame( self::DEFAULTS, $data );
	}

	public function test_anonymous_and_subscriber_are_refused(): void {
		wp_set_current_user( 0 );
		$this->assertContains( $this->dispatch( 'POST', '/preferences', array( 'coastal' => false ) )->get_status(), array( 401, 403 ) );

		$subscriber = self::factory()->user->create( array( 'role' => 'subscriber' ) );
		wp_set_current_user( $subscriber );
		$this->assertContains( $this->dispatch( 'POST', '/preferences', array( 'coastal' => false ) )->get_status(), array( 401, 403 ) );
		$this->assertSame( '', get_user_meta( $subscriber, 'sb_layout_preferences', true ) );
	}

	public function test_admin_config_carries_the_preferences(): void {
		$this->actAsAdmin();
		update_user_meta( get_current_user_id(), 'sb_layout_preferences', array( 'coastal' => false ) );

		( new EnqueueScriptsAdmin() )->handle( 'toplevel_page_solo-booking' );
		$config = (string) wp_scripts()->get_data( 'solo-booking-bundle', 'data' );

		$this->assertStringContainsString( '"preferences":{"statistics":true,"coastal":false,"section_icons":true,"reduce_motion":false}', $config );
		$this->assertTrue( wp_style_is( 'solo-booking-fonts', 'enqueued' ) );
	}
}
