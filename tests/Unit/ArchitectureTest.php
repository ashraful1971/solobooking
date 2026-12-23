<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Unit;

use PHPUnit\Framework\TestCase;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

/** Enforces docs/CONVENTIONS.md where a linter cannot. */
class ArchitectureTest extends TestCase {

	private const ROOT = __DIR__ . '/../../';

	/** @return array<string,string> Relative path => source. */
	private function sources( string ...$directories ): array {
		$sources = [];

		foreach ( $directories as $directory ) {
			foreach ( new RecursiveIteratorIterator( new RecursiveDirectoryIterator( self::ROOT . $directory, RecursiveDirectoryIterator::SKIP_DOTS ) ) as $file ) {
				if ( $file->getExtension() === 'php' ) {
					$sources[ substr( $file->getPathname(), strlen( self::ROOT ) ) ] = (string) file_get_contents( $file->getPathname() );
				}
			}
		}

		$this->assertNotEmpty( $sources );

		return $sources;
	}

	/** @param array<string,string> $sources */
	private function assertNoneMatch( string $pattern, array $sources ): void {
		$this->assertSame( [], array_keys( preg_grep( $pattern, $sources ) ) );
	}

	public function test_core_never_depends_on_the_app(): void {
		$this->assertNoneMatch( '/SoloBooking\\\\App\\\\/', $this->sources( 'core' ) );
	}

	public function test_controllers_do_not_query_or_construct_services(): void {
		$this->assertNoneMatch( '/SoloBooking\\\\App\\\\Models\\\\|QueryBuilder|\$wpdb|\bnew [A-Z]/', $this->sources( 'app/Http/Controllers' ) );
	}

	public function test_models_and_services_know_nothing_about_requests(): void {
		$this->assertNoneMatch( '/Core\\\\Http\\\\(Form)?Request;|App\\\\Http\\\\/', $this->sources( 'app/Models', 'app/Services', 'app/DTOs' ) );
	}

	public function test_migrations_are_written_with_the_schema_builder(): void {
		$this->assertNoneMatch( '/\$wpdb|dbDelta|CREATE TABLE|ALTER TABLE/', $this->sources( 'database' ) );
	}

	public function test_every_file_uses_strict_types_and_blocks_direct_access(): void {
		foreach ( $this->sources( 'app', 'bootstrap', 'core', 'database', 'routes' ) as $path => $source ) {
			$this->assertStringContainsString( 'declare(strict_types=1);', $source, $path );
			$this->assertStringContainsString( "defined( 'ABSPATH' ) || exit;", $source, $path );
		}
	}

	public function test_every_class_method_property_and_constant_is_documented(): void {
		$missing = [];

		foreach ( $this->sources( 'app', 'core', 'database' ) as $path => $source ) {
			foreach ( $this->undocumented( $source ) as $line ) {
				$missing[] = $path . ':' . $line;
			}
		}

		$this->assertSame( [], $missing, count( $missing ) . ' declarations need a docblock with a summary and @since.' );
	}

	/** @return int[] Lines of declarations without a summary and `@since` directly above them. */
	private function undocumented( string $source ): array {
		$lines   = explode( "\n", $source );
		$missing = [];

		foreach ( $lines as $index => $line ) {
			if ( ! preg_match( '/^(?:(?:abstract |final )*(?:class|interface|trait) \w|\t(?:abstract |final |static )*(?:public|protected|private) |\tconst |function )/', $line ) ) {
				continue;
			}

			$end   = $index - 1;
			$start = $end;
			while ( $start > 0 && preg_match( '/^\s*\*/', $lines[ $start ] ) ) {
				--$start;
			}

			$block = implode( "\n", array_slice( $lines, $start, $end - $start + 1 ) );
			if ( ! preg_match( '#^\s*/\*\*\n\s*\* [^@\s].*@since \d+\.\d+\.\d+#s', $block ) ) {
				$missing[] = $index + 1;
			}
		}

		return $missing;
	}
}
