<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\View;

defined( 'ABSPATH' ) || exit;

use Exception;

class View {

	protected static $pluginViewBasePath = null;
	protected static $themeViewBasePath  = null;

	/**
	 * Set the base path for plugin views.
	 */
	public static function setPluginPath( string $path ): void {
		static::$pluginViewBasePath = rtrim( $path, '/' );
	}

	/**
	 * Set the base path for theme views (override support).
	 */
	public static function setThemePath( string $path ): void {
		static::$themeViewBasePath = rtrim( $path, '/' );
	}

	/**
	 * Render a view using dot notation (e.g., "components.button").
	 *
	 * @param string $view Template path in dot notation.
	 * @param array  $data Data to pass to the view.
	 * @return string Rendered HTML output.
	 */
	public static function make( string $view, array $data = [] ): string {
		$path = static::resolveViewPath( $view );

		if ( ! file_exists( $path ) ) {
			/* translators: %s = view file path */
			throw new Exception( esc_html( sprintf( __( 'View not found: %s', 'solo-booking' ), $view ) ) );
		}

		return static::loadTemplate( $path, $data );
	}

	private static function loadTemplate( string $__path, array $__data ): string {
		ob_start();
		foreach ( $__data as $__key => $__val ) {
			$$__key = $__val;
		}
		unset( $__key, $__val, $__data );
		include $__path;
		return (string) ob_get_clean();
	}

	/**
	 * Helper to alias make().
	 */
	public static function render( string $view, array $data = [] ): string {
		return static::make( $view, $data );
	}

	/**
	 * Resolve full file path from dot-notation view.
	 */
	protected static function resolveViewPath( string $view ): string {
		$relativePath = str_replace( '.', '/', $view ) . '.php';

		$themePath  = static::$themeViewBasePath . '/' . $relativePath;
		$pluginPath = static::$pluginViewBasePath . '/' . $relativePath;

		if ( static::$themeViewBasePath && file_exists( $themePath ) ) {
			return wp_normalize_path( $themePath );
		}

		return wp_normalize_path( $pluginPath );
	}
}
