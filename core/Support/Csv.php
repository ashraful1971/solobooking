<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Support;

defined( 'ABSPATH' ) || exit;

final class Csv {

	const BOM = "\xEF\xBB\xBF";

	/**
	 * RFC 4180 CSV with a UTF-8 BOM. Cells that a spreadsheet would run as a formula get a leading apostrophe.
	 *
	 * @param string[]   $header
	 * @param array[]    $rows
	 */
	public static function build( array $header, array $rows ): string {
		$lines = array();
		foreach ( array_merge( array( $header ), $rows ) as $row ) {
			$lines[] = implode( ',', array_map( array( self::class, 'cell' ), $row ) );
		}

		return self::BOM . implode( "\r\n", $lines ) . "\r\n";
	}

	/** @param mixed $value */
	private static function cell( $value ): string {
		$text = (string) $value;

		if ( '' !== $text && false !== strpos( "=+-@\t\r", $text[0] ) ) {
			$text = "'" . $text;
		}

		return '"' . str_replace( '"', '""', $text ) . '"';
	}
}
