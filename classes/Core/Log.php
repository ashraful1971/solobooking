<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core;

class Log {

	public static function error( $msg ) {
		if ( is_array( $msg ) ) {
			$msg = implode( '', $msg );
		}
		$appendAble = fopen( SOLO_BOOKING_PLUGIN_PATH . '/error.log', 'a' );
		$datetime   = gmdate( 'Y/m/d H:i:s' );
		fwrite( $appendAble, "[$datetime] Error: $msg" . PHP_EOL );
		fclose( $appendAble );
	}

	public static function debug( $msg ) {
		if ( is_array( $msg ) ) {
			$msg = implode( '', $msg );
		}
		$appendAble = fopen( SOLO_BOOKING_PLUGIN_PATH . '/error.log', 'a' );
		$datetime   = gmdate( 'Y/m/d H:i:s' );
		fwrite( $appendAble, "[$datetime] Debug: $msg" . PHP_EOL );
		fclose( $appendAble );
	}
}
