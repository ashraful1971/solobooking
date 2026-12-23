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
 * @return mixed
 */
function app( ?string $abstract = null, array $parameters = array() ) {
	$application = Application::getInstance();

	if ( null === $abstract ) {
		return $application;
	}

	return $application->make( $abstract, $parameters );
}
