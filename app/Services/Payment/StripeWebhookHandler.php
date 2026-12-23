<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\DTOs\CardPayment;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Booking\SlotGuard;
use Techimium\SoloBooking\App\Support\StripeSignature;
use UnexpectedValueException;

/**
 * Applies verified Stripe events to bookings and payments.
 *
 * @since 1.0.0
 */
class StripeWebhookHandler {

	/**
	 * Key in a payment's `data` that names the lost dispute already taken off its amount.
	 *
	 * @since 1.0.0
	 */
	private const LOST_DISPUTE = 'sb_lost_dispute';

	/**
	 * Serializes writes to bookings and payments.
	 *
	 * @since 1.0.0
	 * @var SlotGuard
	 */
	private SlotGuard $guard;

	/**
	 * Records card payments that arrived.
	 *
	 * @since 1.0.0
	 * @var CardPayments
	 */
	private CardPayments $cardPayments;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param SlotGuard    $guard        Serializes writes to bookings and payments.
	 * @param CardPayments $cardPayments Records card payments that arrived.
	 */
	public function __construct( SlotGuard $guard, CardPayments $cardPayments ) {
		$this->guard        = $guard;
		$this->cardPayments = $cardPayments;
	}

	/**
	 * Act on an event Stripe sent.
	 *
	 * @since 1.0.0
	 *
	 * @param string $payload   Raw request body.
	 * @param string $signature Value of the Stripe-Signature header.
	 * @return void
	 * @throws UnexpectedValueException When the request is not a signed Stripe event.
	 */
	public function handle( string $payload, string $signature ): void {
		if ( ! StripeSignature::isValid( $payload, $signature, (string) Option::get( OptionName::STRIPE_WEBHOOK_SECRET ), time() ) ) {
			throw new UnexpectedValueException( esc_html__( 'Invalid signature.', 'solo-booking' ) );
		}

		$event  = json_decode( $payload, true );
		$object = $event['data']['object'] ?? null;

		if ( ! is_array( $object ) ) {
			throw new UnexpectedValueException( esc_html__( 'Invalid payload.', 'solo-booking' ) );
		}

		// payment_intent.payment_failed is deliberately not handled: Stripe lets the
		// customer retry on the same intent, so the booking keeps holding its slot
		// until a retry succeeds or the pending-booking expiry releases it.
		switch ( $event['type'] ?? '' ) {
			case 'payment_intent.succeeded':
				$this->cardPayments->settle( CardPayment::fromStripe( array_merge( $object, [ 'status' => 'succeeded' ] ) ) );
				break;
			case 'charge.refunded':
				$this->recordRefund( $object );
				break;
			case 'charge.dispute.created':
				$this->reportDispute( $object );
				break;
			case 'charge.dispute.closed':
				$this->recordLostDispute( $object );
				break;
		}
	}

	/**
	 * A fully refunded charge marks the payment REFUNDED with the whole amount refunded; a partial
	 * refund leaves it COMPLETED and records how much has been given back. Stripe reports the
	 * cumulative amount, so a late, smaller event never lowers it or reopens a full refund.
	 *
	 * @since 1.0.0
	 *
	 * @param array $charge Stripe charge.
	 * @return void
	 */
	private function recordRefund( array $charge ): void {
		$this->guard->run(
			function () use ( $charge ) {
				$payment = $this->paymentOf( $charge );

				if ( $payment ) {
					$this->giveBack( $payment, $charge['refunded'] === true ? $payment->amount : max( $payment->refunded_amount, (int) $charge['amount_refunded'] ) );
				}
			}
		);
	}

	/**
	 * A client asked their bank to reverse the payment: tell the owner, who must answer in Stripe.
	 *
	 * @since 1.0.0
	 *
	 * @param array $dispute Stripe dispute.
	 * @return void
	 */
	private function reportDispute( array $dispute ): void {
		$payment = $this->paymentOf( $dispute );

		if ( $payment && $payment->booking ) {
			do_action( HookName::PAYMENT_DISPUTED, $payment->booking, (int) $dispute['amount'] );
		}
	}

	/**
	 * A lost dispute takes the money back, like a refund. Stripe reports only the disputed amount,
	 * so the dispute is remembered and a repeated event does not count twice.
	 *
	 * @since 1.0.0
	 *
	 * @param array $dispute Stripe dispute.
	 * @return void
	 */
	private function recordLostDispute( array $dispute ): void {
		if ( ( $dispute['status'] ?? '' ) !== 'lost' ) {
			return;
		}

		$this->guard->run(
			function () use ( $dispute ) {
				$payment = $this->paymentOf( $dispute );
				$data    = $payment ? (array) $payment->data : [];

				if ( ! $payment || ( $data[ self::LOST_DISPUTE ] ?? '' ) === $dispute['id'] ) {
					return;
				}

				$payment->update( [ 'data' => wp_json_encode( array_merge( $data, [ self::LOST_DISPUTE => $dispute['id'] ] ) ) ] );
				$this->giveBack( $payment, $payment->refunded_amount + (int) $dispute['amount'] );
			}
		);
	}

	/**
	 * Find the payment a charge or dispute belongs to.
	 *
	 * @since 1.0.0
	 *
	 * @param array $stripeObject Stripe charge or dispute.
	 * @return Payment|null
	 */
	private function paymentOf( array $stripeObject ): ?Payment {
		$id = $stripeObject['payment_intent'] ?? null;

		return $id ? Payment::query()->where( 'transaction_id', $id )->first() : null;
	}

	/**
	 * Record how much of a payment has gone back to the client in total.
	 *
	 * @since 1.0.0
	 *
	 * @param Payment $payment The payment.
	 * @param int     $total   Total given back, in minor units.
	 * @return void
	 */
	private function giveBack( Payment $payment, int $total ): void {
		$full = $payment->status === PaymentStatus::REFUNDED || $total >= $payment->amount;

		$payment->update(
			[
				'status'          => $full ? PaymentStatus::REFUNDED : $payment->status,
				'refunded_amount' => $full ? $payment->amount : $total,
			]
		);

		// bookings.paid_amount is always net of refunds; refunded_amount is the one record of the refund.
		Booking::query()->where( 'payment_id', $payment->id )->update( [ 'paid_amount' => $payment->netAmount() ] );
	}
}
