<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\View;

defined( 'ABSPATH' ) || exit;

use Exception;

/**
 * Renders PHP templates, preferring a copy in the theme.
 *
 * @since 1.0.0
 */
class View {

	/**
	 * Folder of the plugin's views.
	 *
	 * @since 1.0.0
	 * @var mixed
	 */
	protected static $pluginViewBasePath = null;

	/**
	 * Folder of the theme's copies.
	 *
	 * @since 1.0.0
	 * @var mixed
	 */
	protected static $themeViewBasePath = null;

	/**
	 * Set the base path for plugin views.
	 *
	 * @since 1.0.0
	 *
	 * @param string $path Directory of the plugin's views.
	 * @return void
	 */
	public static function setPluginPath( string $path ): void {
		static::$pluginViewBasePath = rtrim( $path, '/' );
	}

	/**
	 * Set the base path for theme views (override support).
	 *
	 * @since 1.0.0
	 *
	 * @param string $path Directory of the theme's overrides.
	 * @return void
	 */
	public static function setThemePath( string $path ): void {
		static::$themeViewBasePath = rtrim( $path, '/' );
	}

	/**
	 * Render a view using dot notation (e.g., "components.button").
	 *
	 * @since 1.0.0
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

	/**
	 * Include a template with its variables.
	 *
	 * @since 1.0.0
	 *
	 * @param string $__path Path of the view.
	 * @param array  $__data Variables for the view.
	 * @return string
	 */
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
	 *
	 * @since 1.0.0
	 *
	 * @param string $view Name with dots for folders, e.g. `emails.booking_update`.
	 * @param array  $data Variables for the view.
	 * @return string
	 */
	public static function render( string $view, array $data = [] ): string {
		return static::make( $view, $data );
	}

	/**
	 * Resolve full file path from dot-notation view.
	 *
	 * @since 1.0.0
	 *
	 * @param string $view Name with dots for folders.
	 * @return string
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
