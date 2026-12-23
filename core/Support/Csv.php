<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Support;

defined( 'ABSPATH' ) || exit;

/**
 * Builds CSV files that are safe to open in a spreadsheet.
 *
 * @since 1.0.0
 */
final class Csv {

	/**
	 * Marks the file as UTF-8 for Excel.
	 *
	 * @since 1.0.0
	 */
	const BOM = "\xEF\xBB\xBF";

	/**
	 * RFC 4180 CSV with a UTF-8 BOM. Cells that a spreadsheet would run as a formula get a leading apostrophe.
	 *
	 * @since 1.0.0
	 *
	 * @param string[] $header Column titles.
	 * @param array[]  $rows   Rows of cells.
	 * @return string
	 */
	public static function build( array $header, array $rows ): string {
		$lines = [];
		foreach ( array_merge( [ $header ], $rows ) as $row ) {
			$lines[] = implode( ',', array_map( [ self::class, 'cell' ], $row ) );
		}

		return self::BOM . implode( "\r\n", $lines ) . "\r\n";
	}

	/**
	 * Quote a value and disarm one that a spreadsheet would run as a formula.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $value Content of the cell.
	 * @return string
	 */
	private static function cell( $value ): string {
		$text = (string) $value;

		if ( '' !== $text && false !== strpos( "=+-@\t\r", $text[0] ) ) {
			$text = "'" . $text;
		}

		return '"' . str_replace( '"', '""', $text ) . '"';
	}
}
