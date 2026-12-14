<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Option;

/**
 * Which payment methods the owner currently offers customers.
 */
class PaymentSettings {

	/** Cash ("pay at the appointment") is on unless the owner switches it off. */
	public function acceptsCash(): bool {
		return '0' !== (string) Option::get( 'accept_cash' );
	}

	/** Card payments need both Stripe keys; otherwise a customer could never complete one. */
	public function acceptsCard(): bool {
		return '' !== (string) Option::get( 'stripe_publishable_key' ) && '' !== (string) Option::get( 'stripe_secret_key' );
	}

	/** Lower-case ISO currency code, as Stripe reports it. */
	public function currency(): string {
		return strtolower( (string) ( Option::get( 'currency' ) ?: 'USD' ) );
	}
}
