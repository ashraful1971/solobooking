<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

/** The pastel tile colour of a service: assigned once, starting at its id, avoiding same-initial peers. */
final class TileColor {

	public const PALETTE = array( 'peach', 'lilac', 'aqua', 'honey', 'blue', 'rose', 'mint', 'orchid' );

	public static function initial( string $name ): string {
		$name = trim( $name );

		if ( '' === $name ) {
			return '?';
		}

		$first = 1 === preg_match( '/^\X/u', $name, $match ) ? $match[0] : substr( $name, 0, 1 );

		return function_exists( 'mb_strtoupper' ) ? mb_strtoupper( $first, 'UTF-8' ) : strtoupper( $first );
	}

	/**
	 * @param array<int,array{name:string,tile_color:?string}> $others Every other service.
	 */
	public static function pick( int $id, string $name, array $others ): string {
		$size  = count( self::PALETTE );
		$start = ( max( 1, $id ) - 1 ) % $size;
		$taken = array();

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
