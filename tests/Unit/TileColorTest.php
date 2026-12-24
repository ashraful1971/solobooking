<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\App\Support\TileColor;

class TileColorTest extends TestCase {

	public function test_ids_start_the_palette_in_order(): void {
		$names  = [ 'Strategy', 'Discovery', 'Web', 'Portfolio', 'Brand' ];
		$colors = [];

		foreach ( $names as $index => $name ) {
			$colors[] = TileColor::pick( $index + 1, $name, [] );
		}

		$this->assertSame( [ 'peach', 'lilac', 'aqua', 'honey', 'blue' ], $colors );
	}

	public function test_the_palette_wraps_every_eight_ids(): void {
		$this->assertSame( 'peach', TileColor::pick( 9, 'Zed', [] ) );
		$this->assertSame( 'orchid', TileColor::pick( 8, 'Zed', [] ) );
	}

	public function test_a_colour_used_by_the_same_initial_is_skipped(): void {
		$others = [
			[
				'name'       => 'Strategy session',
				'tile_color' => 'peach',
			],
		];

		$this->assertSame( 'lilac', TileColor::pick( 9, 'strategy copy', $others ) );
	}

	public function test_other_initials_do_not_block_a_colour(): void {
		$others = [
			[
				'name'       => 'Discovery',
				'tile_color' => 'peach',
			],
		];

		$this->assertSame( 'peach', TileColor::pick( 1, 'Strategy', $others ) );
	}

	public function test_a_full_palette_of_the_same_initial_falls_back_to_the_start_colour(): void {
		$others = [];
		foreach ( TileColor::PALETTE as $color ) {
			$others[] = [
				'name'       => 'Sun',
				'tile_color' => $color,
			];
		}

		$this->assertSame( 'aqua', TileColor::pick( 3, 'Sea', $others ) );
	}

	public function test_services_without_a_colour_yet_are_ignored(): void {
		$others = [
			[
				'name'       => 'Sun',
				'tile_color' => null,
			],
		];

		$this->assertSame( 'peach', TileColor::pick( 1, 'Sea', $others ) );
	}

	public function test_ids_below_one_use_the_first_colour(): void {
		$this->assertSame( 'peach', TileColor::pick( 0, 'Zed', [] ) );
	}

	/** @dataProvider initials */
	public function test_initial_is_the_uppercased_first_grapheme( string $name, string $expected ): void {
		$this->assertSame( $expected, TileColor::initial( $name ) );
	}

	/** @return array<string,array{string,string}> */
	public function initials(): array {
		return [
			'plain'     => [ '  strategy', 'S' ],
			'accent'    => [ 'élan', 'É' ],
			'emoji zwj' => [ '👩‍💻 Studio', '👩‍💻' ],
			'empty'     => [ '   ', '?' ],
		];
	}
}
