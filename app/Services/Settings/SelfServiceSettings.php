<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Settings;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;

/**
 * The owner's customer self-service and reminder settings, with defaults for
 * sites that have not saved them yet.
 */
class SelfServiceSettings {

	/** Hours before the start a reminder is sent; 0 turns reminders off. */
	public function reminderHours(): int {
		return max( 0, (int) ( Option::get( OptionName::REMINDER_HOURS ) ?? 24 ) );
	}

	public function allowCustomerCancel(): bool {
		return '0' !== (string) ( Option::get( OptionName::ALLOW_CUSTOMER_CANCEL ) ?? '1' );
	}

	/** How long before the start a customer can no longer cancel; 0 means any time before it. */
	public function cancelCutoffHours(): int {
		return max( 0, (int) ( Option::get( OptionName::CANCEL_CUTOFF_HOURS ) ?? 24 ) );
	}
}
