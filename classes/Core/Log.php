<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core;

defined( 'ABSPATH' ) || exit;

class Log {

	public static function error( $msg ): void {
		self::write( 'Error', $msg );
	}

	public static function debug( $msg ): void {
		self::write( 'Debug', $msg );
	}

	/**
	 * Append a line to the plugin's error.log, falling back to PHP's error_log
	 * when the plugin directory is not writable (e.g. locked-down hosting).
	 *
	 * @param mixed $msg
	 */
	private static function write( string $level, $msg ): void {
		if ( is_array( $msg ) ) {
			$msg = implode( '', $msg );
		}

		$line = sprintf( '[%s] %s: %s', gmdate( 'Y/m/d H:i:s' ), $level, (string) $msg );
		$file = SOLO_BOOKING_PLUGIN_PATH . '/error.log';

		$writable = file_exists( $file ) ? is_writable( $file ) : is_writable( dirname( $file ) );

		if ( ! $writable ) {
			// phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
			error_log( 'SoloBooking ' . $line );
			return;
		}

		$handle = fopen( $file, 'a' );
		fwrite( $handle, $line . PHP_EOL );
		fclose( $handle );
	}
}
