<?php

declare(strict_types=1);

// Plugin files guard against direct access with `defined( 'ABSPATH' ) || exit;`.
// Define it so the suite can autoload them (tests are never shipped).
defined( 'ABSPATH' ) || define( 'ABSPATH', dirname( __DIR__ ) . '/' );

require_once dirname( __DIR__ ) . '/vendor/autoload.php';

if ( ! function_exists( '__' ) ) {
	function __( $text, $domain = 'default' ) {
		return $text;
	}
}
