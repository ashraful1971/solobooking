<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Contracts;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Http\Request;
use WP_Error;

/**
 * Decides whether a request may reach its controller.
 *
 * @since 1.0.0
 */
interface Middleware {

	/**
	 * Check the request. Runs as the route's WordPress permission callback.
	 *
	 * @since 1.0.0
	 *
	 * @param Request $request       The request.
	 * @param string  ...$parameters Values after the class name in the route, e.g. `Limit::class . ':slots,60'`.
	 * @return true|WP_Error True to continue.
	 */
	public function handle( Request $request, string ...$parameters );
}
