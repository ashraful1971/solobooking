<?php

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Application;

if ( ! function_exists( 'app' ) ) {
	/**
	 * Resolve something from the container, or return the Application itself.
	 *
	 * Usage:
	 *   app()                          → Application (the container)
	 *   app(MyService::class)          → resolved MyService instance
	 *   app(MyService::class, ['x'=>1])→ resolved with primitive overrides
	 */
	/**
	 * @param string|null $abstract
	 * @return mixed
	 */
	function app( ?string $abstract = null, array $parameters = array() ) {
		$application = Application::getInstance();

		if ( $abstract === null ) {
			return $application;
		}

		return $application->make( $abstract, $parameters );
	}
}
