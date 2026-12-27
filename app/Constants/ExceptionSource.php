<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * Where time off or extra hours come from.
 *
 * @since 1.0.0
 */
final class ExceptionSource {

	/**
	 * Entered by the owner.
	 *
	 * @since 1.0.0
	 */
	const MANUAL = 'manual';
}
