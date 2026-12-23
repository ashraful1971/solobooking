<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Settings;

use Techimium\SoloBooking\Core\Database\DB;

defined( 'ABSPATH' ) || exit;

/**
 * Per-user admin layout preferences (the sliders menu in each page header).
 */
class LayoutPreferences {

	const META_KEY = 'sb_layout_preferences';

	const DEFAULTS = array(
		'statistics'    => true,
		'coastal'       => true,
		'section_icons' => true,
		'reduce_motion' => false,
	);

	public function forUser( int $user_id ): array {
		$stored = get_user_meta( $user_id, self::META_KEY, true );

		return $this->merge( self::DEFAULTS, is_array( $stored ) ? $stored : array() );
	}

	/**
	 * Read-merge-write under a per-user lock with a fresh read, so two quick toggles of
	 * different keys in parallel requests can't overwrite each other.
	 *
	 * @param array<string,bool> $changes Unknown keys are ignored.
	 */
	public function update( int $user_id, array $changes ): array {
		return DB::withLock(
			'layout_prefs_' . $user_id,
			5,
			function () use ( $user_id, $changes ) {
				wp_cache_delete( $user_id, 'user_meta' );
				$preferences = $this->merge( $this->forUser( $user_id ), $changes );
				update_user_meta( $user_id, self::META_KEY, $preferences );

				return $preferences;
			}
		);
	}

	private function merge( array $base, array $changes ): array {
		foreach ( array_keys( self::DEFAULTS ) as $key ) {
			if ( array_key_exists( $key, $changes ) ) {
				$base[ $key ] = (bool) $changes[ $key ];
			}
		}

		return $base;
	}
}
