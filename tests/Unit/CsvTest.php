<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Techimium\SoloBooking\Core\Support\Csv;

class CsvTest extends TestCase {

	public function test_it_starts_with_a_bom_and_uses_crlf_lines(): void {
		$csv = Csv::build( array( 'A', 'B' ), array( array( 1, 'x' ) ) );

		$this->assertSame( "\xEF\xBB\xBF\"A\",\"B\"\r\n\"1\",\"x\"\r\n", $csv );
	}

	public function test_it_quotes_commas_quotes_and_newlines(): void {
		$csv = Csv::build( array( 'A' ), array( array( "a,\"b\"\nc" ) ) );

		$this->assertStringContainsString( "\"a,\"\"b\"\"\nc\"", $csv );
	}

	/** @dataProvider formulaStarts */
	public function test_it_neutralises_formula_cells( string $value ): void {
		$csv = Csv::build( array( 'A' ), array( array( $value ) ) );

		$this->assertStringContainsString( "\"'" . $value . '"', $csv );
	}

	public function formulaStarts(): array {
		return array( array( '=1+1' ), array( '+1' ), array( '-1' ), array( '@x' ), array( "\tx" ), array( "\rx" ) );
	}

	public function test_it_leaves_ordinary_and_empty_cells_alone(): void {
		$csv = Csv::build( array( 'A' ), array( array( 'plain' ), array( '' ) ) );

		$this->assertStringContainsString( "\"plain\"\r\n\"\"\r\n", $csv );
	}
}
