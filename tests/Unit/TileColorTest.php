<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Support\TileColor;

class TileColorTest extends TestCase {

	public function test_ids_start_the_palette_in_order(): void {
		$names  = array( 'Strategy', 'Discovery', 'Web', 'Portfolio', 'Brand' );
		$colors = array();

		foreach ( $names as $index => $name ) {
			$colors[] = TileColor::pick( $index + 1, $name, array() );
		}

		$this->assertSame( array( 'peach', 'lilac', 'aqua', 'honey', 'blue' ), $colors );
	}

	public function test_the_palette_wraps_every_eight_ids(): void {
		$this->assertSame( 'peach', TileColor::pick( 9, 'Zed', array() ) );
		$this->assertSame( 'orchid', TileColor::pick( 8, 'Zed', array() ) );
	}

	public function test_a_colour_used_by_the_same_initial_is_skipped(): void {
		$others = array( array( 'name' => 'Strategy session', 'tile_color' => 'peach' ) );

		$this->assertSame( 'lilac', TileColor::pick( 9, 'strategy copy', $others ) );
	}

	public function test_other_initials_do_not_block_a_colour(): void {
		$others = array( array( 'name' => 'Discovery', 'tile_color' => 'peach' ) );

		$this->assertSame( 'peach', TileColor::pick( 1, 'Strategy', $others ) );
	}

	public function test_a_full_palette_of_the_same_initial_falls_back_to_the_start_colour(): void {
		$others = array();
		foreach ( TileColor::PALETTE as $color ) {
			$others[] = array( 'name' => 'Sun', 'tile_color' => $color );
		}

		$this->assertSame( 'aqua', TileColor::pick( 3, 'Sea', $others ) );
	}

	public function test_services_without_a_colour_yet_are_ignored(): void {
		$others = array( array( 'name' => 'Sun', 'tile_color' => null ) );

		$this->assertSame( 'peach', TileColor::pick( 1, 'Sea', $others ) );
	}

	public function test_ids_below_one_use_the_first_colour(): void {
		$this->assertSame( 'peach', TileColor::pick( 0, 'Zed', array() ) );
	}

	/** @dataProvider initials */
	public function test_initial_is_the_uppercased_first_grapheme( string $name, string $expected ): void {
		$this->assertSame( $expected, TileColor::initial( $name ) );
	}

	/** @return array<string,array{string,string}> */
	public function initials(): array {
		return array(
			'plain'     => array( '  strategy', 'S' ),
			'accent'    => array( 'élan', 'É' ),
			'emoji zwj' => array( "👩‍💻 Studio", "👩‍💻" ),
			'empty'     => array( '   ', '?' ),
		);
	}
}
