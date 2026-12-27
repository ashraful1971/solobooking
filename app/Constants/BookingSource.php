<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * Where a booking was made.
 *
 * @since 1.0.0
 */
final class BookingSource {

	/**
	 * By the client, with the booking form.
	 *
	 * @since 1.0.0
	 */
	const FORM = 'form';

	/**
	 * By the owner, in the admin.
	 *
	 * @since 1.0.0
	 */
	const ADMIN = 'admin';
}
