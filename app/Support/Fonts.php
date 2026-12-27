<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

/**
 * The bundled font faces (SoloInter, SoloLiterata, SoloCardo). Registered in document
 * scope because shadow roots ignore @font-face; the faces still apply inside them.
 *
 * @since 1.0.0
 */
final class Fonts {

	/**
	 * Style handle.
	 *
	 * @since 1.0.0
	 */
	const HANDLE = 'solo-booking-fonts';

	/**
	 * Load the bundled fonts.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public static function enqueue(): void {
		if ( ! wp_style_is( self::HANDLE, 'registered' ) ) {
			$asset = include SOLO_BOOKING_PLUGIN_PATH . 'build/fonts.asset.php';
			wp_register_style( self::HANDLE, SOLO_BOOKING_PLUGIN_URL . '/build/fonts.css', [], $asset['version'] );
		}

		wp_enqueue_style( self::HANDLE );
	}
}
