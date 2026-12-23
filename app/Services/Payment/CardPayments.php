<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use DomainException;
use Exception;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Contracts\PaymentGateway;
use Techimium\SoloBooking\App\DTOs\CardPayment;
use Techimium\SoloBooking\App\DTOs\TimeSlot;
use Techimium\SoloBooking\App\Exceptions\PaymentGatewayException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Booking\SlotGuard;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\Core\Support\Log;

/**
 * Keeps a booking's card payment in step with the gateway.
 *
 * The webhook, the visitor's return from paying and the cleanup of unfinished checkouts all end in
 * settle(), so a payment is recorded the same way, and once, whoever hears of it first.
 *
 * @since 1.0.0
 */
class CardPayments {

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
	 * Takes card payments.
	 *
	 * @since 1.0.0
	 * @var PaymentGateway
	 */
	private PaymentGateway $gateway;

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
	private SlotService $slots;

	/**
	 * Reads the payment settings.
	 *
	 * @since 1.0.0
	 * @var PaymentSettings
	 */
	private PaymentSettings $settings;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param PaymentGateway  $gateway  Takes card payments.
	 * @param SlotGuard       $guard    Prevents two bookings from taking the same time.
	 * @param SlotService     $slots    Computes free times.
	 * @param PaymentSettings $settings Reads the payment settings.
	 */
	public function __construct( PaymentGateway $gateway, SlotGuard $guard, SlotService $slots, PaymentSettings $settings ) {
		$this->gateway  = $gateway;
		$this->guard    = $guard;
		$this->slots    = $slots;
		$this->settings = $settings;
	}

	/**
	 * Ask the gateway whether an awaited payment has arrived, and record it if so. Does not rely on
	 * the webhook, which may be late, blocked or set up with the wrong secret.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return void
	 */
	public function sync( Booking $booking ): void {
		$id = $this->openPaymentId( $booking );

		if ( $id === null ) {
			return;
		}

		try {
			$payment = $this->gateway->find( $id );
		} catch ( PaymentGatewayException $exception ) {
			Log::error( sprintf( 'The card payment of booking %d could not be checked: %s', $booking->id, $exception->getMessage() ) );
			return;
		}

		if ( $payment->paid ) {
			$this->settle( $payment );
		}
	}

	/**
	 * Make sure an unfinished card payment can no longer be paid. When the money was already taken
	 * it is recorded instead, so re-read the booking afterwards.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return bool False when the payment turned out to be paid.
	 * @throws PaymentGatewayException When the gateway cannot answer now; trying again may work.
	 */
	public function close( Booking $booking ): bool {
		$id = $this->openPaymentId( $booking );

		if ( $id === null ) {
			return true;
		}

		try {
			$payment = $this->gateway->find( $id );

			if ( $payment->paid ) {
				$this->settle( $payment );

				return false;
			}

			if ( ! $payment->cancelled ) {
				$this->gateway->cancel( $id );
			}
		} catch ( PaymentGatewayException $exception ) {
			if ( ! $exception->lostAccess() ) {
				throw $exception;
			}

			Log::error( sprintf( 'The card payment of booking %d could not be cancelled: %s', $booking->id, $exception->getMessage() ) );
		}

		return true;
	}

	/**
	 * Apply a paid card payment to the booking it was created for, but only when it is the very
	 * payment recorded when that booking was made. Any other one, such as another site's on a shared
	 * account, is logged and ignored.
	 *
	 * @since 1.0.0
	 *
	 * @param CardPayment $card What the gateway reports.
	 * @return void
	 */
	public function settle( CardPayment $card ): void {
		$booking = Booking::find( $card->bookingId );

		if ( ! $booking ) {
			return;
		}

		$utc    = new DateTimeZone( 'UTC' );
		$slot   = new TimeSlot( new DateTimeImmutable( $booking->start_utc, $utc ), new DateTimeImmutable( $booking->end_utc, $utc ) );
		$type   = $booking->bookingType;
		$buffer = $type ? $this->slots->bufferMinutes( $type ) : 0;

		try {
			$outcome = $this->guard->claim(
				$slot,
				$buffer,
				fn () => $this->apply( $booking->id, $card, true ),
				$booking->id
			);
		} catch ( Exception $e ) {
			if ( ! $e instanceof DomainException && $e->getCode() !== 409 ) {
				throw $e;
			}

			// The slot this booking held has since been reclaimed, or the booking was
			// cancelled before the payment was seen. The charge already succeeded on the
			// gateway's side, so the payment is still recorded — the booking is rejected
			// instead of approved into a conflict, and the owner is notified to refund it.
			$outcome = $this->guard->run( fn () => $this->apply( $booking->id, $card, false ) );
		}

		if ( $outcome === null ) {
			return;
		}

		$this->slots->flushCache();

		$fresh = Booking::findOrFail( $booking->id );

		if ( $outcome['result'] === self::CONFLICT ) {
			// Fired instead of `solo_booking/payment_completed` when a paid booking cannot be
			// approved. Payload: the (now rejected) booking and the id of the payment recorded
			// against it, for manual reconciliation.
			do_action( HookName::PAYMENT_CONFLICT, $fresh, $outcome['payment_id'] );
		} else {
			do_action( HookName::PAYMENT_COMPLETED, $fresh, $outcome['payment_id'] );
		}
	}

	/**
	 * Runs inside the booking lock and a transaction, on freshly read rows, so a second report of
	 * the same payment racing this one finds it already completed.
	 *
	 * @since 1.0.0
	 *
	 * @param int         $bookingId Id of the booking.
	 * @param CardPayment $card      What the gateway reports.
	 * @param bool        $approve   False records the payment but rejects the booking (the conflict path).
	 * @return array{result: string, payment_id: int}|null Null when the payment was ignored.
	 * @throws DomainException When the booking can no longer be approved.
	 */
	private function apply( int $bookingId, CardPayment $card, bool $approve ): ?array {
		$booking = Booking::findOrFail( $bookingId );
		$payment = $booking->payment;

		if ( ! $payment || $payment->transaction_id !== $card->id ) {
			Log::error( sprintf( 'Card payment %s ignored: it is not the payment of booking %d.', $card->id, $booking->id ) );

			return null;
		}

		if ( ! $payment->awaitsCard() ) {
			return null;
		}

		$received = [
			'status'  => PaymentStatus::COMPLETED,
			'paid_at' => gmdate( 'Y-m-d H:i:s' ),
			'data'    => wp_json_encode( $card->details ),
		];
		$result   = [ 'payment_id' => $payment->id ];

		if ( ! $approve ) {
			$payment->update( array_merge( $received, [ 'amount' => $card->amount ] ) );
			$booking->update(
				[
					'status'      => BookingStatus::REJECTED,
					'paid_amount' => $card->amount,
				]
			);

			return array_merge( $result, [ 'result' => self::CONFLICT ] );
		}

		if ( $card->amount !== $payment->amount || $card->currency !== $this->settings->currency() ) {
			Log::error( sprintf( 'Card payment %s for booking %d arrived as %d %s, not the amount expected.', $card->id, $booking->id, $card->amount, $card->currency ) );

			throw new DomainException( 'The payment is not the amount expected.' );
		}

		if ( $booking->status === BookingStatus::APPROVED ) {
			// Approved by the owner while the card payment was still outstanding: record
			// the money without touching the status.
			$payment->update( $received );
			$booking->update( [ 'paid_amount' => $card->amount ] );

			return array_merge( $result, [ 'result' => self::RECORDED ] );
		}

		if ( ! in_array( $booking->status, [ BookingStatus::PENDING, BookingStatus::EXPIRED ], true ) ) {
			throw new DomainException( 'The booking can no longer be approved.' );
		}

		$payment->update( $received );
		$booking->update(
			[
				'status'      => BookingStatus::APPROVED,
				'paid_amount' => $card->amount,
			]
		);

		return array_merge( $result, [ 'result' => self::APPROVED ] );
	}

	/**
	 * Get the gateway's id of a card payment that has not arrived.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return string|null Null when no card payment is open.
	 */
	private function openPaymentId( Booking $booking ): ?string {
		$payment = $booking->payment;

		return $payment && $payment->awaitsCard() && $payment->transaction_id ? (string) $payment->transaction_id : null;
	}
}
