<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * Who cancelled a booking.
 *
 * @since 1.0.0
 */
final class CancelledBy {

	/**
	 * The owner, in the admin.
	 *
	 * @since 1.0.0
	 */
	const OWNER = 'owner';

	/**
	 * The client, with their manage link.
	 *
	 * @since 1.0.0
	 */
	const CUSTOMER = 'customer';
}
