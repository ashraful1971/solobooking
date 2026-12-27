<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Actions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\FormDesign;
use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Shortcodes\BookingForm;
use Techimium\SoloBooking\Core\WordPress\Hook;
use function Techimium\SoloBooking\app;

/**
 * Adds the booking form block.
 *
 * @since 1.0.0
 */
class RegisterBlocks extends Hook {

	/**
	 * Get the WordPress hook to listen to.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getName(): string {
		return 'init';
	}

	/**
	 * Get the hook type.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function getType(): string {
		return self::ACTION;
	}

	/**
	 * Register the block and its editor data.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed ...$args Arguments the hook passes.
	 * @return void
	 */
	public function handle( ...$args ): void {
		$block = register_block_type(
			SOLO_BOOKING_PLUGIN_PATH . 'build/blocks/booking-form',
			[
				'render_callback' => [ $this, 'render' ],
			]
		);

		if ( $block && ! empty( $block->editor_script_handles ) ) {
			$handle = $block->editor_script_handles[0];
			wp_set_script_translations( $handle, 'solo-booking', SOLO_BOOKING_PLUGIN_PATH . 'languages' );

			add_action(
				'enqueue_block_editor_assets',
				function () use ( $handle ) {
					$this->localizeEditor( $handle );
				}
			);
		}
	}

	/**
	 * The editor preview needs only the site design and where to change it: no public API calls.
	 *
	 * @since 1.0.0
	 *
	 * @param string $handle Script handle.
	 * @return void
	 */
	public function localizeEditor( string $handle ): void {
		wp_localize_script(
			$handle,
			'soloBookingBlock',
			[
				'siteDesign'  => FormDesign::sanitize( Option::get( OptionName::FORM_DESIGN ) ) ?? FormDesign::FALLBACK,
				'settingsUrl' => admin_url( 'admin.php?page=solo-booking#/settings/booking-form' ),
			]
		);
	}

	/**
	 * Render the block as the shortcode does.
	 *
	 * @since 1.0.0
	 *
	 * @param array $attributes Block attributes; `design` is the only one.
	 * @return string
	 */
	public function render( $attributes = [] ): string {
		$design = is_array( $attributes ) && isset( $attributes['design'] ) ? $attributes['design'] : '';

		return app( BookingForm::class )->callback( [ 'design' => $design ] );
	}
}
