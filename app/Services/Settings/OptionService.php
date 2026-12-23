<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Settings;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;

/**
 * Reads and writes the owner's settings.
 *
 * @since 1.0.0
 */
class OptionService {

	/**
	 * Computes free times.
	 *
	 * @since 1.0.0
	 * @var SlotService
	 */
	private SlotService $slotService;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param SlotService $slotService Computes free times.
	 */
	public function __construct( SlotService $slotService ) {
		$this->slotService = $slotService;
	}

	/**
	 * List every setting, with secrets left blank.
	 *
	 * @since 1.0.0
	 *
	 * @return Option[]
	 */
	public function all(): array {
		return array_map( [ $this, 'redact' ], Option::query()->get() );
	}

	/**
	 * Get a setting, left blank when it is a secret.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Id of the record.
	 * @return Option
	 */
	public function find( int $id ): Option {
		return $this->redact( Option::findOrFail( $id ) );
	}

	/**
	 * Check whether the Stripe secret key is stored.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function hasStripeSecret(): bool {
		return (bool) Option::get( OptionName::STRIPE_SECRET_KEY );
	}

	/**
	 * Check whether the webhook secret is stored.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function hasStripeWebhookSecret(): bool {
		return (bool) Option::get( OptionName::STRIPE_WEBHOOK_SECRET );
	}

	/**
	 * Store settings. An empty secret means "keep the current one".
	 *
	 * @since 1.0.0
	 *
	 * @param array<string,string> $values Checked and sanitized values by name.
	 * @return void
	 */
	public function save( array $values ): void {
		foreach ( $values as $name => $value ) {
			if ( $value !== '' || ! in_array( $name, OptionName::SECRETS, true ) ) {
				Option::set( $name, $value );
			}
		}

		$this->slotService->flushCache();
	}

	/**
	 * Blank a secret.
	 *
	 * @since 1.0.0
	 *
	 * @param Option $option The setting.
	 * @return Option
	 */
	private function redact( Option $option ): Option {
		if ( in_array( $option->name, OptionName::SECRETS, true ) ) {
			$option->value = '';
		}

		return $option;
	}
}
