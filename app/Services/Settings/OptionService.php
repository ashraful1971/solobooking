<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Settings;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;

/** Reads and writes the owner's settings. */
class OptionService {

	private SlotService $slotService;

	public function __construct( SlotService $slotService ) {
		$this->slotService = $slotService;
	}

	/** @return Option[] */
	public function all(): array {
		return array_map( [ $this, 'redact' ], Option::query()->get() );
	}

	public function find( int $id ): Option {
		return $this->redact( Option::findOrFail( $id ) );
	}

	public function hasStripeSecret(): bool {
		return (bool) Option::get( OptionName::STRIPE_SECRET_KEY );
	}

	public function hasStripeWebhookSecret(): bool {
		return (bool) Option::get( OptionName::STRIPE_WEBHOOK_SECRET );
	}

	/**
	 * Store settings. An empty secret means "keep the current one".
	 *
	 * @param array<string,string> $values Checked and sanitized values by name.
	 */
	public function save( array $values ): void {
		foreach ( $values as $name => $value ) {
			if ( '' !== $value || ! in_array( $name, OptionName::SECRETS, true ) ) {
				Option::set( $name, $value );
			}
		}

		$this->slotService->flushCache();
	}

	private function redact( Option $option ): Option {
		if ( in_array( $option->name, OptionName::SECRETS, true ) ) {
			$option->value = '';
		}

		return $option;
	}
}
