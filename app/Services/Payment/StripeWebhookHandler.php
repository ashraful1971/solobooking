<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use DomainException;
use Exception;
use Stripe\Webhook;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\DTOs\TimeSlot;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Booking\SlotGuard;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\Core\Support\Log;

/**
 * Applies verified Stripe events to bookings and payments.
 *
 * @since 1.0.0
 */
class StripeWebhookHandler {

	/**
	 * The payment confirmed its booking.
	 *
	 * @since 1.0.0
	 */
	private const APPROVED = 'approved';

	/**
	 * The payment was stored without changing its booking.
	 *
	 * @since 1.0.0
	 */
	private const RECORDED = 'recorded';

	/**
	 * The money arrived but the booking could not be confirmed.
	 *
	 * @since 1.0.0
	 */
	private const CONFLICT = 'conflict';

	/**
	 * Prevents two bookings from taking the same time.
	 *
	 * @since 1.0.0
	 * @var SlotGuard
	 */
	private SlotGuard $guard;

	/**
	 * Computes free times.
	 *
	 * @since 1.0.0
	 * @var SlotService
	 */
	private SlotService $slotService;

	/**
	 * Reads the payment settings.
	 *
	 * @since 1.0.0
	 * @var PaymentSettings
	 */
	private PaymentSettings $paymentSettings;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param SlotGuard       $guard           Prevents two bookings from taking the same time.
	 * @param SlotService     $slotService     Computes free times.
	 * @param PaymentSettings $paymentSettings Reads the payment settings.
	 */
	public function __construct( SlotGuard $guard, SlotService $slotService, PaymentSettings $paymentSettings ) {
		$this->guard           = $guard;
		$this->slotService     = $slotService;
		$this->paymentSettings = $paymentSettings;
	}

	/**
	 * Act on an event Stripe sent.
	 *
	 * @since 1.0.0
	 *
	 * @param string $payload   Raw request body.
	 * @param string $signature Value of the Stripe-Signature header.
	 * @return void
	 * @throws \UnexpectedValueException|\Stripe\Exception\SignatureVerificationException
	 */
	public function handle( string $payload, string $signature ): void {
		$secret = (string) ( Option::get( OptionName::STRIPE_WEBHOOK_SECRET ) ?? '' );
		if ( '' === $secret ) {
			throw new \UnexpectedValueException( 'Webhook secret is not configured.' );
		}
		$event = Webhook::constructEvent( $payload, $signature, $secret );

		if ( $event->type === 'payment_intent.succeeded' ) {
			$this->approvePaidBooking( $event->data->object );
		}

		// payment_intent.payment_failed is deliberately not handled: Stripe lets the
		// customer retry on the same intent, so the booking keeps holding its slot
		// until a retry succeeds or the pending-booking expiry releases it.

		if ( $event->type === 'charge.refunded' ) {
			$this->recordRefund( $event->data->object );
		}
	}

	/**
	 * A fully refunded charge marks the payment REFUNDED with the whole amount refunded; a partial
	 * refund leaves it COMPLETED and records how much has been given back. Stripe reports the
	 * cumulative amount, so a late, smaller event never lowers it or reopens a full refund.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $charge Stripe charge.
	 * @return void
	 */
	private function recordRefund( $charge ): void {
		if ( empty( $charge['payment_intent'] ) ) {
			return;
		}

		$this->guard->run(
			static function () use ( $charge ) {
				$payment = Payment::query()->where( 'transaction_id', $charge['payment_intent'] )->first();

				if ( ! $payment ) {
					return;
				}

				if ( true === $charge['refunded'] || PaymentStatus::REFUNDED === $payment->status ) {
					$payment->update(
						[
							'status'          => PaymentStatus::REFUNDED,
							'refunded_amount' => (int) $payment->amount,
						]
					);
				} else {
					$payment->update( [ 'refunded_amount' => max( (int) $payment->refunded_amount, min( (int) $payment->amount, (int) $charge['amount_refunded'] ) ) ] );
				}

				// bookings.paid_amount is always net of refunds; refunded_amount is the one record of the refund.
				Booking::query()->where( 'payment_id', $payment->id )->update( [ 'paid_amount' => Payment::findOrFail( (int) $payment->id )->netAmount() ] );
			}
		);
	}

	/**
	 * Apply a succeeded payment intent to the booking it was created for — but only
	 * when the intent really is the payment that booking is waiting for: the very
	 * intent recorded when it was created, same booking id, amount and currency.
	 * Anything else is logged and ignored so a crafted or unrelated intent (or one
	 * from another site on a shared Stripe account) cannot approve a booking.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $intent Stripe payment intent.
	 * @return void
	 */
	private function approvePaidBooking( $intent ): void {
		$booking = Booking::find( (int) ( $intent['metadata']['sb_booking_id'] ?? 0 ) );

		if ( ! $booking ) {
			return;
		}

		$utc    = new DateTimeZone( 'UTC' );
		$slot   = new TimeSlot( new DateTimeImmutable( $booking->start_utc, $utc ), new DateTimeImmutable( $booking->end_utc, $utc ) );
		$type   = $booking->bookingType;
		$buffer = $type ? $this->slotService->bufferMinutes( $type ) : 0;

		try {
			$outcome = $this->guard->claim(
				$slot,
				$buffer,
				fn () => $this->applyIntent( $booking->id, $intent, true ),
				$booking->id
			);
		} catch ( Exception $e ) {
			if ( ! $e instanceof DomainException && 409 !== $e->getCode() ) {
				throw $e;
			}

			// The slot this booking held has since been reclaimed, or the booking was
			// cancelled before the webhook arrived. The charge already succeeded on
			// Stripe's side, so the payment is still recorded — the booking is rejected
			// instead of approved into a conflict, and the owner is notified to refund it.
			$outcome = $this->guard->run( fn () => $this->applyIntent( $booking->id, $intent, false ) );
		}

		if ( null === $outcome ) {
			return;
		}

		$this->slotService->flushCache();

		$fresh = Booking::findOrFail( $booking->id );

		if ( self::CONFLICT === $outcome['result'] ) {
			// Fired instead of `solo_booking/payment_completed` when a paid booking cannot be
			// approved. Payload: the (now rejected) booking and the id of the payment recorded
			// against it, for manual reconciliation.
			do_action( HookName::PAYMENT_CONFLICT, $fresh, $outcome['payment_id'] );
		} elseif ( self::APPROVED === $outcome['result'] || self::RECORDED === $outcome['result'] ) {
			do_action( HookName::PAYMENT_COMPLETED, $fresh, $outcome['payment_id'] );
		}
	}

	/**
	 * Runs inside the booking lock and a transaction, on freshly read rows, so a
	 * duplicate delivery racing this one finds the payment already completed.
	 *
	 * @since 1.0.0
	 *
	 * @param int   $bookingId Id of the booking.
	 * @param mixed $intent    Stripe payment intent.
	 * @param bool  $approve   False records the payment but rejects the booking (the conflict path).
	 * @return array{result: string, payment_id: int}|null Null when the intent was ignored.
	 * @throws DomainException When the booking can no longer be approved.
	 */
	private function applyIntent( int $bookingId, $intent, bool $approve ): ?array {
		$booking = Booking::findOrFail( $bookingId );
		$payment = $booking->payment;

		if ( ! $this->isExpectedPayment( $booking, $payment, $intent ) ) {
			return null;
		}

		$received = [
			'status'  => PaymentStatus::COMPLETED,
			'paid_at' => gmdate( 'Y-m-d H:i:s' ),
			'data'    => wp_json_encode( $intent->toArray() ),
		];
		$paid     = (int) $intent['amount'];
		$result   = [ 'payment_id' => $payment->id ];

		if ( ! $approve ) {
			$payment->update( $received );
			$booking->update(
				[
					'status'      => BookingStatus::REJECTED,
					'paid_amount' => $paid,
				]
			);

			return array_merge( $result, [ 'result' => self::CONFLICT ] );
		}

		if ( BookingStatus::APPROVED === $booking->status ) {
			// Approved by the owner while the card payment was still outstanding: record
			// the money without touching the status.
			$payment->update( $received );
			$booking->update( [ 'paid_amount' => $paid ] );

			return array_merge( $result, [ 'result' => self::RECORDED ] );
		}

		if ( ! in_array( $booking->status, [ BookingStatus::PENDING, BookingStatus::EXPIRED ], true ) ) {
			throw new DomainException( 'The booking can no longer be approved.' );
		}

		$payment->update( $received );
		$booking->update(
			[
				'status'      => BookingStatus::APPROVED,
				'paid_amount' => $paid,
			]
		);

		return array_merge( $result, [ 'result' => self::APPROVED ] );
	}

	/**
	 * Check that an intent matches the booking it names.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking      $booking The booking.
	 * @param Payment|null $payment The payment.
	 * @param mixed        $intent  Stripe payment intent.
	 * @return bool
	 */
	private function isExpectedPayment( Booking $booking, ?Payment $payment, $intent ): bool {
		if ( $payment && PaymentStatus::COMPLETED === $payment->status && $payment->transaction_id === $intent['id'] ) {
			return false;
		}

		if (
			$payment
			&& PaymentMethod::STRIPE === $payment->method
			&& PaymentStatus::PENDING === $payment->status
			&& $payment->transaction_id === $intent['id']
			&& (int) $intent['amount'] === $payment->amount
			&& strtolower( (string) $intent['currency'] ) === $this->paymentSettings->currency()
		) {
			return true;
		}

		Log::error(
			sprintf(
				'Stripe intent %s ignored: it does not match the payment expected for booking %d (amount %s %s).',
				$intent['id'],
				$booking->id,
				$intent['amount'],
				$intent['currency']
			)
		);

		return false;
	}
}
