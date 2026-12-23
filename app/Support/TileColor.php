<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

/**
 * The pastel tile colour of a service: assigned once, starting at its id, avoiding same-initial peers.
 *
 * @since 1.0.0
 */
final class TileColor {

	/**
	 * Colours a service can have.
	 *
	 * @since 1.0.0
	 */
	public const PALETTE = [ 'peach', 'lilac', 'aqua', 'honey', 'blue', 'rose', 'mint', 'orchid' ];

	/**
	 * Get the letter shown on the tile.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Name of the service.
	 * @return string
	 */
	public static function initial( string $name ): string {
		$name = trim( $name );

		if ( '' === $name ) {
			return '?';
		}

		$first = 1 === preg_match( '/^\X/u', $name, $match ) ? $match[0] : substr( $name, 0, 1 );

		return function_exists( 'mb_strtoupper' ) ? mb_strtoupper( $first, 'UTF-8' ) : strtoupper( $first );
	}

	/**
	 * Choose a colour that differs from services with the same initial.
	 *
	 * @since 1.0.0
	 *
	 * @param int                                              $id     Id of the record.
	 * @param string                                           $name   Name of the service.
	 * @param array<int,array{name:string,tile_color:?string}> $others Every other service.
	 * @return string
	 */
	public static function pick( int $id, string $name, array $others ): string {
		$size  = count( self::PALETTE );
		$start = ( max( 1, $id ) - 1 ) % $size;
		$taken = [];

		foreach ( $others as $other ) {
			if ( self::initial( (string) $other['name'] ) === self::initial( $name ) && ! empty( $other['tile_color'] ) ) {
				$taken[] = $other['tile_color'];
			}
		}

		for ( $step = 0; $step < $size; $step++ ) {
			$color = self::PALETTE[ ( $start + $step ) % $size ];

			if ( ! in_array( $color, $taken, true ) ) {
				return $color;
			}
		}

		return self::PALETTE[ $start ];
	}
}
