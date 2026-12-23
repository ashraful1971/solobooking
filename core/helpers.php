<?php

declare(strict_types=1);

namespace Techimium\SoloBooking;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Foundation\Application;

/**
 * Resolve something from the container, or return the Application itself.
 *
 * Namespaced on purpose: a global app() could silently bind to another plugin's
 * (Acorn/Sage). Import it with `use function Techimium\SoloBooking\app;`.
 *
 *   app()                           → Application (the container)
 *   app( MyService::class )         → resolved MyService instance
 *   app( MyService::class, [...] )  → resolved with primitive overrides
 *
 * @since 1.0.0
 *
 * @param string|null $abstract   Class or interface name.
 * @param array       $parameters Constructor arguments by name, overriding what the container would pass.
 * @return mixed
 */
function app( ?string $abstract = null, array $parameters = [] ) {
	$application = Application::getInstance();

	if ( $abstract === null ) {
		return $application;
	}

	return $application->make( $abstract, $parameters );
}
