<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

/**
 * The bundled font faces (SoloInter, SoloLiterata, SoloCardo). Registered in document
 * scope because shadow roots ignore @font-face; the faces still apply inside them.
 */
final class Fonts {

	const HANDLE = 'solo-booking-fonts';

	public static function enqueue(): void {
		if ( ! wp_style_is( self::HANDLE, 'registered' ) ) {
			$asset = include SOLO_BOOKING_PLUGIN_PATH . 'build/fonts.asset.php';
			wp_register_style( self::HANDLE, SOLO_BOOKING_PLUGIN_URL . '/build/fonts.css', array(), $asset['version'] );
		}

		wp_enqueue_style( self::HANDLE );
	}
}
