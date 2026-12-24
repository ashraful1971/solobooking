<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Settings;

use Techimium\SoloBooking\Core\Database\DB;

defined( 'ABSPATH' ) || exit;

/**
 * Per-user admin layout preferences (the sliders menu in each page header).
 *
 * @since 1.0.0
 */
class LayoutPreferences {

	/**
	 * User meta that holds the preferences.
	 *
	 * @since 1.0.0
	 */
	const META_KEY = 'sb_layout_preferences';

	/**
	 * Preference => value for a new user.
	 *
	 * @since 1.0.0
	 */
	const DEFAULTS = [
		'statistics'    => true,
		'coastal'       => true,
		'section_icons' => true,
		'reduce_motion' => false,
	];

	/**
	 * Get a user's preferences.
	 *
	 * @since 1.0.0
	 *
	 * @param int $userId Id of the user.
	 * @return array
	 */
	public function forUser( int $userId ): array {
		$stored = get_user_meta( $userId, self::META_KEY, true );

		return $this->merge( self::DEFAULTS, is_array( $stored ) ? $stored : [] );
	}

	/**
	 * Read-merge-write under a per-user lock with a fresh read, so two quick toggles of
	 * different keys in parallel requests can't overwrite each other.
	 *
	 * @since 1.0.0
	 *
	 * @param int                $userId  Id of the user.
	 * @param array<string,bool> $changes Unknown keys are ignored.
	 * @return array
	 */
	public function update( int $userId, array $changes ): array {
		return DB::withLock(
			'layout_prefs_' . $userId,
			5,
			function () use ( $userId, $changes ) {
				wp_cache_delete( $userId, 'user_meta' );
				$preferences = $this->merge( $this->forUser( $userId ), $changes );
				update_user_meta( $userId, self::META_KEY, $preferences );

				return $preferences;
			}
		);
	}

	/**
	 * Apply known boolean values.
	 *
	 * @since 1.0.0
	 *
	 * @param array $base    Current preferences.
	 * @param array $changes Preferences to change.
	 * @return array
	 */
	private function merge( array $base, array $changes ): array {
		foreach ( array_keys( self::DEFAULTS ) as $key ) {
			if ( array_key_exists( $key, $changes ) ) {
				$base[ $key ] = (bool) $changes[ $key ];
			}
		}

		return $base;
	}
}
