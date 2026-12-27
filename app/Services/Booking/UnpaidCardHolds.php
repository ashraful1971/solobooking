<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Exceptions\PaymentGatewayException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Payment\CardPayments;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\Core\Support\Log;
use Throwable;

/**
 * Ends card checkouts that were not finished, so their time is free again and nobody can still be
 * charged for it.
 *
 * @since 1.0.0
 */
class UnpaidCardHolds {

	/**
	 * How long an unpaid card booking holds its slot.
	 *
	 * @since 1.0.0
	 */
	private const HOLD_MINUTES = 30;

	/**
	 * After this long the time is freed even when the gateway still cannot say whether it was paid.
	 * A payment that shows up later is confirmed if the time is still free, else reported for a refund.
	 *
	 * @since 1.0.0
	 */
	private const GIVE_UP_MINUTES = 120;

	/**
	 * Checkouts handled in one run; each takes one or two requests to the gateway.
	 *
	 * @since 1.0.0
	 */
	private const BATCH = 20;

	/**
	 * Cancels payments at the gateway.
	 *
	 * @since 1.0.0
	 * @var CardPayments
	 */
	private CardPayments $cardPayments;

	/**
	 * Caches free times.
	 *
	 * @since 1.0.0
	 * @var SlotService
	 */
	private SlotService $slots;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param CardPayments $cardPayments Cancels payments at the gateway.
	 * @param SlotService  $slots        Caches free times.
	 */
	public function __construct( CardPayments $cardPayments, SlotService $slots ) {
		$this->cardPayments = $cardPayments;
		$this->slots        = $slots;
	}

	/**
	 * End every checkout that ran out of time.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function sweep(): void {
		$bookings = Booking::awaitingCard( $this->minutesAgo( self::HOLD_MINUTES ) )->orderBy( 'created_at', 'ASC' )->limit( self::BATCH )->get();
		$giveUp   = $this->minutesAgo( self::GIVE_UP_MINUTES );
		$outage   = null;

		foreach ( $bookings as $booking ) {
			try {
				// One unanswered request is enough: waiting for every booking would stall the cron run.
				if ( $outage ) {
					throw $outage;
				}

				if ( $this->cardPayments->close( $booking ) ) {
					$this->end( $booking );
				}
			} catch ( PaymentGatewayException $exception ) {
				$this->logFailure( $booking, $exception );
				$outage = $exception->status() === 0 ? $exception : null;

				if ( $booking->created_at < $giveUp ) {
					$this->expire( $booking );
				}
			} catch ( Throwable $exception ) {
				// One broken booking must not keep the others from being handled.
				$this->logFailure( $booking, $exception );
			}
		}
	}

	/**
	 * Free the time of a checkout the visitor leaves. Does nothing when it was paid after all.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return void
	 */
	public function release( Booking $booking ): void {
		if ( ! $booking->payment || ! $booking->payment->awaitsCard() ) {
			return;
		}

		try {
			$closed = $this->cardPayments->close( $booking );
		} catch ( PaymentGatewayException $exception ) {
			$this->logFailure( $booking, $exception );
			$closed = true;
		}

		if ( $closed ) {
			$this->expire( $booking );
		}
	}

	/**
	 * Settle what becomes of a booking whose card payment can no longer arrive.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return void
	 */
	private function end( Booking $booking ): void {
		if ( $booking->status !== BookingStatus::APPROVED ) {
			$this->expire( $booking );
			return;
		}

		// The owner confirmed it without waiting for the card, so what is owed is due at the appointment.
		$booking->payment->update(
			[
				'method'         => PaymentMethod::CASH,
				'transaction_id' => null,
			]
		);
	}

	/**
	 * Free a pending booking's time.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return void
	 */
	private function expire( Booking $booking ): void {
		// The status is checked in the query: a payment may have confirmed the booking since it was read.
		$expired = Booking::query()
			->where( 'id', $booking->id )
			->where( 'status', BookingStatus::PENDING )
			->update( [ 'status' => BookingStatus::EXPIRED ] );

		if ( $expired ) {
			$this->slots->flushCache();
		}
	}

	/**
	 * Note a checkout that could not be closed.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking   $booking   The booking.
	 * @param Throwable $exception What went wrong.
	 * @return void
	 */
	private function logFailure( Booking $booking, Throwable $exception ): void {
		Log::error( sprintf( 'The unfinished checkout of booking %d could not be closed: %s', $booking->id, $exception->getMessage() ) );
	}

	/**
	 * Get a past moment as the database stores it.
	 *
	 * @since 1.0.0
	 *
	 * @param int $minutes Minutes before now.
	 * @return string UTC, Y-m-d H:i:s.
	 */
	private function minutesAgo( int $minutes ): string {
		return gmdate( 'Y-m-d H:i:s', time() - $minutes * MINUTE_IN_SECONDS );
	}
}
