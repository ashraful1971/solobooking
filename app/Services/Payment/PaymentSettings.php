<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Pricing;
use Techimium\SoloBooking\App\Support\StripeKeys;

/**
 * Which payment methods the owner currently offers customers.
 */
class PaymentSettings {

	/** Stripe rejects charges below this many minor units. */
	public const MIN_CARD_CHARGE = 50;

	/** Cash ("pay at the appointment") is on unless the owner switches it off. */
	public function acceptsCash(): bool {
		return '0' !== (string) Option::get( 'accept_cash' );
	}

	/**
	 * Card payments need both Stripe keys and the webhook secret: without the webhook
	 * nothing ever approves a paid booking, so the customer would be charged for a
	 * slot that is released again after the hold expires. Keys from different modes
	 * (test and live) cannot take a payment either.
	 */
	public function acceptsCard(): bool {
		$publishable = (string) Option::get( 'stripe_publishable_key' );
		$secret      = (string) Option::get( 'stripe_secret_key' );

		return '' !== $publishable
			&& '' !== $secret
			&& '' !== (string) Option::get( 'stripe_webhook_secret' )
			&& ! StripeKeys::modesDiffer( $publishable, $secret );
	}

	/** No way to pay while an active service asks for money: customers cannot book it online. */
	public function blocksPaidServices(): bool {
		if ( $this->acceptsCash() || $this->acceptsCard() ) {
			return false;
		}

		foreach ( BookingType::offered()->get() as $type ) {
			if ( Pricing::deposit( (int) $type->price, (string) $type->deposit_type, (int) $type->deposit_amount ) > 0 ) {
				return true;
			}
		}

		return false;
	}

	/** Lower-case ISO currency code, as Stripe reports it. */
	public function currency(): string {
		return strtolower( BusinessProfile::currency() );
	}
}
