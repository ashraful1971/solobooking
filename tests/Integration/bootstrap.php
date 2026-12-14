<?php

declare(strict_types=1);

$root = dirname( __DIR__, 2 );

require_once $root . '/vendor/autoload.php';

$core = rtrim( getenv( 'WP_CORE_DIR' ) ?: $root . '/vendor/.wp-core', '/' );

if ( ! file_exists( $core . '/wp-settings.php' ) ) {
	$version = preg_replace( '/(\.0)+$/', '', Composer\InstalledVersions::getVersion( 'wp-phpunit/wp-phpunit' ) );
	passthru( sprintf( '%s %s %s', escapeshellarg( __DIR__ . '/../bin/install-wp-core.sh' ), escapeshellarg( $version ), escapeshellarg( $core ) ), $status );

	if ( 0 !== $status ) {
		fwrite( STDERR, "Could not download WordPress core. Set WP_CORE_DIR to an existing WordPress directory.\n" );
		exit( 1 );
	}
}

define( 'WP_TESTS_CONFIG_FILE_PATH', __DIR__ . '/wp-tests-config.php' );

$tests_dir = $root . '/vendor/wp-phpunit/wp-phpunit';

require_once $tests_dir . '/includes/functions.php';

tests_add_filter(
	'muplugins_loaded',
	static function () use ( $root ) {
		require $root . '/solo-booking.php';
	}
);

require $tests_dir . '/includes/bootstrap.php';

require_once __DIR__ . '/IntegrationTestCase.php';
