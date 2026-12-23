<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\StripeKeys;

/**
 * Which payment methods the owner currently offers customers.
 *
 * @since 1.0.0
 */
class PaymentSettings {

	/**
	 * Stripe rejects charges below this many minor units.
	 *
	 * @since 1.0.0
	 */
	public const MIN_CARD_CHARGE = 50;

	/**
	 * Cash ("pay at the appointment") is on unless the owner switches it off.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function acceptsCash(): bool {
		return (string) Option::get( OptionName::ACCEPT_CASH ) !== '0';
	}

	/**
	 * Card payments need both Stripe keys and the webhook secret: without the webhook
	 * nothing ever approves a paid booking, so the customer would be charged for a
	 * slot that is released again after the hold expires. Keys from different modes
	 * (test and live) cannot take a payment either.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function acceptsCard(): bool {
		$publishable = (string) Option::get( OptionName::STRIPE_PUBLISHABLE_KEY );
		$secret      = (string) Option::get( OptionName::STRIPE_SECRET_KEY );

		return $publishable !== ''
			&& $secret !== ''
			&& (string) Option::get( OptionName::STRIPE_WEBHOOK_SECRET ) !== ''
			&& ! StripeKeys::modesDiffer( $publishable, $secret );
	}

	/**
	 * No way to pay while an active service asks for money: customers cannot book it online.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function blocksPaidServices(): bool {
		if ( $this->acceptsCash() || $this->acceptsCard() ) {
			return false;
		}

		foreach ( BookingType::offered()->get() as $type ) {
			if ( $type->deposit() > 0 ) {
				return true;
			}
		}

		return false;
	}

	/**
	 * Lower-case ISO currency code, as Stripe reports it.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function currency(): string {
		return strtolower( BusinessProfile::currency() );
	}
}
