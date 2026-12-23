<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database;

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.DirectDatabaseQuery.SchemaChange -- transactions and advisory locks have no WordPress API

use RuntimeException;
use Throwable;

/**
 * Small database helpers for the things wpdb does not expose directly:
 * transactions and MySQL named advisory locks. Both run on wpdb's single
 * shared connection, so every query inside a callback participates.
 *
 * @since 1.0.0
 */
final class DB {

	/**
	 * Run $callback inside a transaction — commit on success, roll back on throw.
	 * The callback's return value is passed through.
	 *
	 * @since 1.0.0
	 *
	 * @param callable $callback Receives the query to add conditions to.
	 * @return mixed
	 */
	public static function transaction( callable $callback ) {
		global $wpdb;

		$wpdb->query( 'START TRANSACTION' );

		try {
			$result = $callback();
			$wpdb->query( 'COMMIT' );

			return $result;
		} catch ( Throwable $e ) {
			$wpdb->query( 'ROLLBACK' );
			throw $e;
		}
	}

	/**
	 * Run $callback while holding a MySQL named advisory lock, serializing the
	 * critical section across requests and processes. The lock is always released,
	 * even if the callback throws.
	 *
	 * @since 1.0.0
	 *
	 * @param string   $name     Name of the lock.
	 * @param int      $timeout  Seconds to wait.
	 * @param callable $callback Receives the query to add conditions to.
	 * @return mixed
	 * @throws RuntimeException When the lock cannot be acquired within $timeout seconds.
	 */
	public static function withLock( string $name, int $timeout, callable $callback ) {
		global $wpdb;

		$lock     = self::lockName( $name );
		$acquired = (int) $wpdb->get_var( $wpdb->prepare( 'SELECT GET_LOCK(%s, %d)', $lock, $timeout ) );

		if ( $acquired !== 1 ) {
			throw new RuntimeException( 'The server is busy. Please try again.', 503 );
		}

		try {
			return $callback();
		} finally {
			$wpdb->query( $wpdb->prepare( 'SELECT RELEASE_LOCK(%s)', $lock ) );
		}
	}

	/**
	 * Namespace the lock by database + table prefix so installations sharing a
	 * MySQL server never collide. MySQL caps lock names at 64 characters.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Name of the lock.
	 * @return string
	 */
	private static function lockName( string $name ): string {
		global $wpdb;

		return substr( $wpdb->dbname . '.' . $wpdb->prefix . $name, 0, 64 );
	}
}
