<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\View;

defined( 'ABSPATH' ) || exit;

use Exception;

class View {

	protected static $plugin_view_base_path = null;
	protected static $theme_view_base_path  = null;

	/**
	 * Set the base path for plugin views.
	 */
	public static function set_plugin_path( string $path ): void {
		static::$plugin_view_base_path = rtrim( $path, '/' );
	}

	/**
	 * Set the base path for theme views (override support).
	 */
	public static function set_theme_path( string $path ): void {
		static::$theme_view_base_path = rtrim( $path, '/' );
	}

	/**
	 * Render a view using dot notation (e.g., "components.button").
	 *
	 * @param string $view Template path in dot notation.
	 * @param array  $data Data to pass to the view.
	 * @return string Rendered HTML output.
	 */
	public static function make( string $view, array $data = array() ): string {
		$path = static::resolve_view_path( $view );

		if ( ! file_exists( $path ) ) {
			/* translators: %s = view file path */
			throw new Exception( esc_html( sprintf( __( 'View not found: %s', 'solo-booking' ), $view ) ) );
		}

		return static::load_template( $path, $data );
	}

	private static function load_template( string $__path, array $__data ): string {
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
	public static function render( string $view, array $data = array() ): string {
		return static::make( $view, $data );
	}

	/**
	 * Resolve full file path from dot-notation view.
	 */
	protected static function resolve_view_path( string $view ): string {
		$relative_path = str_replace( '.', '/', $view ) . '.php';

		$theme_path  = static::$theme_view_base_path . '/' . $relative_path;
		$plugin_path = static::$plugin_view_base_path . '/' . $relative_path;

		if ( static::$theme_view_base_path && file_exists( $theme_path ) ) {
			return wp_normalize_path( $theme_path );
		}

		return wp_normalize_path( $plugin_path );
	}
}
