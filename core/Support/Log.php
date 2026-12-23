<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Support;

defined( 'ABSPATH' ) || exit;

/**
 * Writes to the plugin's log file.
 *
 * @since 1.0.0
 */
class Log {

	/**
	 * Log a problem.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $msg Text to log.
	 * @return void
	 */
	public static function error( $msg ): void {
		self::write( 'Error', $msg );
	}

	/**
	 * Log a detail that helps to find a problem.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $msg Text to log.
	 * @return void
	 */
	public static function debug( $msg ): void {
		self::write( 'Debug', $msg );
	}

	/**
	 * Stores the per-install random log-filename suffix (see logFileName()).
	 *
	 * @since 1.0.0
	 */
	private const FILENAME_OPTION = 'solo_booking_log_suffix';

	/**
	 * Append a line to a randomly-named log file in the uploads dir (survives plugin
	 * updates, unlike the plugin directory), falling back to PHP's error_log when the
	 * directory is not writable (e.g. locked-down hosting).
	 *
	 * @since 1.0.0
	 *
	 * @param string $level 'error' or 'debug'.
	 * @param mixed  $msg   Text to log.
	 * @return void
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

		if ( ! file_exists( $dir . '/.htaccess' ) ) {
			// Apache/LiteSpeed only — Nginx has no per-directory config file to drop in here,
			// which is exactly why the filename itself is also randomized below.
			// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents
			file_put_contents( $dir . '/.htaccess', "Require all denied\nDeny from all\n" );
		}

		// phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log -- appends to the protected plugin log file
		if ( error_log( $line . PHP_EOL, 3, $dir . '/' . self::logFileName() ) === false ) {
			// phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
			error_log( 'SoloBooking ' . $line );
		}
	}

	/**
	 * A log filename with a per-install random suffix, so it can't be guessed or
	 * scraped by a generic crawler on a host that doesn't honor .htaccess. Generated
	 * once and persisted in wp_options (not the plugin's own sb_options table, which
	 * may not exist yet the first time this runs) so it's stable across requests.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	private static function logFileName(): string {
		$suffix = get_option( self::FILENAME_OPTION );

		if ( ! is_string( $suffix ) || $suffix === '' ) {
			$suffix = bin2hex( random_bytes( 8 ) );
			update_option( self::FILENAME_OPTION, $suffix, false );
		}

		return "error-{$suffix}.log";
	}
}
