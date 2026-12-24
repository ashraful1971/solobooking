<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Settings;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;

/**
 * The owner's customer self-service and reminder settings, with defaults for
 * sites that have not saved them yet.
 *
 * @since 1.0.0
 */
class SelfServiceSettings {

	/**
	 * Hours before the start a reminder is sent; 0 turns reminders off.
	 *
	 * @since 1.0.0
	 *
	 * @return int
	 */
	public function reminderHours(): int {
		return max( 0, (int) ( Option::get( OptionName::REMINDER_HOURS ) ?? 24 ) );
	}

	/**
	 * Check whether clients can cancel online.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function allowCustomerCancel(): bool {
		$allowed = Option::get( OptionName::ALLOW_CUSTOMER_CANCEL ) ?? '1';

		return (string) $allowed !== '0';
	}

	/**
	 * How long before the start a customer can no longer cancel; 0 means any time before it.
	 *
	 * @since 1.0.0
	 *
	 * @return int
	 */
	public function cancelCutoffHours(): int {
		return max( 0, (int) ( Option::get( OptionName::CANCEL_CUTOFF_HOURS ) ?? 24 ) );
	}
}
