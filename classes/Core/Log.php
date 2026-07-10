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
	 * Append a line to error.log in the uploads dir (survives plugin updates,
	 * unlike the plugin directory), falling back to PHP's error_log when the
	 * directory is not writable (e.g. locked-down hosting).
	 *
	 * @param mixed $msg
	 */
	private static function write( string $level, $msg ): void {
		if ( is_array( $msg ) ) {
			$msg = implode( '', $msg );
		}

		$line = sprintf( '[%s] %s: %s', gmdate( 'Y/m/d H:i:s' ), $level, (string) $msg );
		$dir  = trailingslashit( wp_upload_dir()['basedir'] ) . 'solo-booking';

		if ( ! is_dir( $dir ) && ! wp_mkdir_p( $dir ) ) {
			// phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
			error_log( 'SoloBooking ' . $line );
			return;
		}

		if ( ! file_exists( $dir . '/index.php' ) ) {
			// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents
			file_put_contents( $dir . '/index.php', "<?php // Silence is golden.\n" );
		}

		$file   = $dir . '/error.log';
		$handle = fopen( $file, 'a' );

		if ( false === $handle ) {
			// phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
			error_log( 'SoloBooking ' . $line );
			return;
		}

		fwrite( $handle, $line . PHP_EOL );
		fclose( $handle );
	}
}
