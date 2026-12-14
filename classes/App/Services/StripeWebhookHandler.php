<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Exception;
use Stripe\Webhook;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\Core\DB;
use Techimium\SoloBooking\Core\Log;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\Enums\PaymentMethod;
use Techimium\SoloBooking\Enums\PaymentStatus;

/**
 * Applies verified Stripe events to bookings and payments.
 */
class StripeWebhookHandler {

	private BookingService $bookingService;
	private SlotService $slotService;
	private PaymentSettings $paymentSettings;

	public function __construct( BookingService $bookingService, SlotService $slotService, PaymentSettings $paymentSettings ) {
		$this->bookingService  = $bookingService;
		$this->slotService     = $slotService;
		$this->paymentSettings = $paymentSettings;
	}

	/**
	 * @throws \UnexpectedValueException|\Stripe\Exception\SignatureVerificationException
	 */
	public function handle( string $payload, string $signature ): void {
		$secret = (string) ( Option::get( 'stripe_webhook_secret' ) ?? '' );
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
			Payment::query()
				->where( 'transaction_id', $event->data->object['payment_intent'] )
				->update( array( 'status' => PaymentStatus::REFUNDED ) );
		}
	}

	/**
	 * Approve the booking a succeeded payment intent belongs to — but only when the
	 * intent really is the payment that booking is waiting for: same booking id
	 * (our own `sb_booking_id` metadata), amount and currency. Anything else is
	 * logged and ignored so a crafted or unrelated intent cannot approve a booking.
	 */
	private function approvePaidBooking( $intent ): void {
		$booking = Booking::find( (int) ( $intent['metadata']['sb_booking_id'] ?? 0 ) );

		if ( ! $booking || $booking->status === BookingStatus::APPROVED ) {
			return;
		}

		if ( Payment::query()->where( 'transaction_id', $intent['id'] )->exists() ) {
			return;
		}

		$payment = $booking->payment;

		if (
			! $payment
			|| $payment->method !== PaymentMethod::STRIPE
			|| $payment->status !== PaymentStatus::PENDING
			|| (int) $intent['amount'] !== $payment->amount
			|| strtolower( (string) $intent['currency'] ) !== $this->paymentSettings->currency()
		) {
			Log::error(
				sprintf(
					'Stripe intent %s ignored: it does not match the payment expected for booking %d (amount %s %s).',
					$intent['id'],
					$booking->id,
					$intent['amount'],
					$intent['currency']
				)
			);
			return;
		}

		$received = array(
			'transaction_id' => $intent['id'],
			'status'         => PaymentStatus::COMPLETED,
			'data'           => wp_json_encode( $intent ),
		);

		$utc   = new DateTimeZone( 'UTC' );
		$start = new DateTimeImmutable( (string) $booking->start_utc, $utc );
		$end   = new DateTimeImmutable( (string) $booking->end_utc, $utc );
		$type  = $booking->bookingType;

		try {
			$this->bookingService->withSlotGuard(
				$start,
				$end,
				$booking->id,
				$type ? $this->slotService->bufferMinutes( $type ) : 0,
				function () use ( $booking, $payment, $received, $intent ) {
					$payment->update( $received );
					$booking->update(
						array(
							'status'      => BookingStatus::APPROVED,
							'paid_amount' => (int) $intent['amount'],
						)
					);
				}
			);
		} catch ( Exception $e ) {
			// The slot this booking held has since been reclaimed by another booking (e.g.
			// this booking expired or was cancelled before the webhook arrived). The charge
			// already succeeded on Stripe's side, so the payment is still recorded — the
			// booking is rejected instead of approved into a conflicting slot, and the owner
			// is notified to reconcile it manually (refund or offer a different slot).
			DB::transaction(
				function () use ( $booking, $payment, $received, $intent ) {
					$payment->update( $received );
					$booking->update(
						array(
							'status'      => BookingStatus::REJECTED,
							'paid_amount' => (int) $intent['amount'],
						)
					);
				}
			);

			$this->slotService->flushCache();

			// Fired instead of `solo_booking/payment_completed` when a webhook's approval
			// conflicts with a slot reclaimed by another booking. Payload: the (now rejected)
			// booking and the id of the payment recorded against it, for manual reconciliation.
			do_action( 'solo_booking/payment_conflict', $booking, $payment->id );
			return;
		}

		$this->slotService->flushCache();

		do_action( 'solo_booking/payment_completed', $booking, $payment->id );
	}
}
