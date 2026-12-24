<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database;

defined( 'ABSPATH' ) || exit;

use ReflectionClass;

/**
 * Runs each migration once and remembers which ones ran.
 *
 * @since 1.0.0
 */
final class Migrator {

	/**
	 * Option with the names of the migrations that ran.
	 *
	 * @since 1.0.0
	 */
	public const OPTION = 'sb_migrations';

	/**
	 * Seconds to wait while another request migrates.
	 *
	 * @since 1.0.0
	 */
	private const LOCK_TIMEOUT = 10;

	/**
	 * Run the migrations that have not run on this site, in order. Each is remembered as soon as it is
	 * done, so after a failure the next attempt continues with the one that failed.
	 *
	 * @since 1.0.0
	 *
	 * @param Migration[] $migrations Every migration of the plugin.
	 * @return void
	 */
	public function run( array $migrations ): void {
		DB::withLock(
			'migrations',
			self::LOCK_TIMEOUT,
			static function () use ( $migrations ): void {
				// Another request may have run some while this one waited for the lock.
				wp_cache_delete( self::OPTION, 'options' );
				wp_cache_delete( 'notoptions', 'options' );

				$done = (array) get_option( self::OPTION, [] );

				foreach ( $migrations as $migration ) {
					$name = ( new ReflectionClass( $migration ) )->getShortName();

					if ( in_array( $name, $done, true ) ) {
						continue;
					}

					$migration->up();

					$done[] = $name;
					update_option( self::OPTION, $done, false );
				}
			}
		);
	}
}
