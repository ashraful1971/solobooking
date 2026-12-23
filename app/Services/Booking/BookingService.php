<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use RuntimeException;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\DTOs\AdminBookingData;
use Techimium\SoloBooking\App\Exceptions\PaymentGatewayException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Payment\CardPayments;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\Core\Database\DB;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\Response;
use Techimium\SoloBooking\Core\Support\Log;

/**
 * What the owner does with a booking: create, edit, mark as paid, cancel and delete.
 *
 * @since 1.0.0
 */
class BookingService {

	/**
	 * Knows which times are offered.
	 *
	 * @since 1.0.0
	 * @var SlotService
	 */
	private SlotService $slots;

	/**
	 * Prevents double bookings.
	 *
	 * @since 1.0.0
	 * @var SlotGuard
	 */
	private SlotGuard $guard;

	/**
	 * Closes card payments that are no longer wanted.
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
	 * @param SlotService  $slots        Knows which times are offered.
	 * @param SlotGuard    $guard        Prevents double bookings.
	 * @param CardPayments $cardPayments Closes card payments that are no longer wanted.
	 */
	public function __construct( SlotService $slots, SlotGuard $guard, CardPayments $cardPayments ) {
		$this->slots        = $slots;
		$this->guard        = $guard;
		$this->cardPayments = $cardPayments;
	}

	/**
	 * Create a booking for a client. It is confirmed at once, and the deposit is either recorded
	 * as received in cash or left pending.
	 *
	 * @since 1.0.0
	 *
	 * @param AdminBookingData $data What the owner entered.
	 * @return Booking
	 * @throws ValidationException When the service or time is not offered.
	 */
	public function createFromAdmin( AdminBookingData $data ): Booking {
		$bookingType = BookingType::findOrInvalid( $data->bookingTypeId );
		$slot        = $this->slots->resolve( $bookingType, $data->date, $data->startTime );

		$this->slots->assertBookable( $bookingType, $slot );

		$deposit = $bookingType->deposit();
		$payment = null;
		$columns = array_merge(
			[ 'status' => BookingStatus::APPROVED ],
			$data->columns(),
			$slot->columns(),
			[
				'amount'      => $bookingType->price,
				'paid_amount' => $data->paid ? $deposit : 0,
			]
		);

		$booking = $this->guard->claim(
			$slot,
			$this->slots->bufferMinutes( $bookingType ),
			static function () use ( $columns, $data, $deposit, &$payment ) {
				if ( $deposit > 0 ) {
					$payment = Payment::create(
						[
							'amount'  => $deposit,
							'method'  => PaymentMethod::CASH,
							'status'  => $data->paid ? PaymentStatus::COMPLETED : PaymentStatus::PENDING,
							'paid_at' => $data->paid ? gmdate( 'Y-m-d H:i:s' ) : null,
						]
					);

					$columns['payment_id'] = $payment->id;
				}

				return Booking::create( $columns );
			}
		);

		do_action(
			HookName::BOOKING_CREATED,
			$booking,
			false,
			[
				'source'          => 'admin',
				'notify_customer' => $data->notifyCustomer,
			]
		);

		if ( $data->paid && $payment ) {
			do_action( HookName::BOOKING_PAID, $booking, $payment );
		}

		$this->slots->flushCache();

		return $booking;
	}

	/**
	 * Edit a booking. Moving it re-arms the reminder; changing the service reprices it, unless a
	 * payment was already received.
	 *
	 * @since 1.0.0
	 *
	 * @param int              $id   Booking id.
	 * @param AdminBookingData $data What the owner entered.
	 * @return Booking
	 * @throws ValidationException When the service or time is not offered, or the service can no longer change.
	 */
	public function updateFromAdmin( int $id, AdminBookingData $data ): Booking {
		$bookingType    = BookingType::findOrInvalid( $data->bookingTypeId );
		$booking        = Booking::findOrFail( $id );
		$slot           = $this->slots->resolve( $bookingType, $data->date, $data->startTime );
		$columns        = array_merge( $data->columns(), $slot->columns() );
		$serviceChanged = $booking->booking_type_id !== $bookingType->id;
		$rescheduled    = $columns['start_utc'] !== $booking->start_utc || $columns['end_utc'] !== $booking->end_utc;
		$previousStart  = $booking->start_local;

		// The unchanged slot is re-offered by the picker, so only a move or a new service is checked.
		if ( $rescheduled || $serviceChanged ) {
			$this->slots->assertBookable( $bookingType, $slot, $id );
		}

		if ( $rescheduled ) {
			$columns['reminder_sent_at'] = null;
		}

		// An ordinary edit must not overwrite the financial record with the service's current price.
		if ( $serviceChanged ) {
			$columns['amount'] = $bookingType->price;
		}

		if ( $data->status !== null && BookingStatus::isTerminal( $data->status ) ) {
			$this->closeCardPayment( $booking );
		}

		$this->guard->claim(
			$slot,
			$this->slots->bufferMinutes( $bookingType ),
			function () use ( $booking, $columns, $serviceChanged, $bookingType ) {
				if ( $serviceChanged ) {
					$columns['payment_id'] = $this->repricePayment( $booking, $bookingType->deposit() );
				}

				return $booking->update( $columns );
			},
			$id
		);

		$this->slots->flushCache();

		if ( $rescheduled && $booking->status === BookingStatus::APPROVED ) {
			do_action( HookName::BOOKING_RESCHEDULED, $booking, $previousStart );
		}

		return $booking;
	}

	/**
	 * Record that the owner received a pending cash payment.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Booking id.
	 * @return Booking
	 * @throws ValidationException When there is no cash payment to collect.
	 */
	public function markPaid( int $id ): Booking {
		Booking::findOrFail( $id );

		// Checked on rows read inside the lock, so a concurrent cancel, webhook or second click
		// sees the outcome of this one.
		$payment = $this->guard->run(
			function () use ( $id ) {
				$booking = Booking::findOrFail( $id );
				$payment = $booking->payment;

				$this->assertCashDue( $booking, $payment );

				$payment->update(
					[
						'status'  => PaymentStatus::COMPLETED,
						'paid_at' => gmdate( 'Y-m-d H:i:s' ),
					]
				);
				$booking->update(
					[
						'status'      => BookingStatus::APPROVED,
						'paid_amount' => $payment->amount,
					]
				);

				return $payment;
			}
		);

		$booking = Booking::findOrFail( $id );

		do_action( HookName::BOOKING_PAID, $booking, $payment );

		return $booking;
	}

	/**
	 * Cancel a booking and free its time.
	 *
	 * @since 1.0.0
	 *
	 * @param int  $id         Booking id.
	 * @param bool $byCustomer Whether the client cancelled it.
	 * @return void
	 * @throws RuntimeException When the booking has already ended in another state.
	 */
	public function cancel( int $id, bool $byCustomer = false ): void {
		// Before the booking is read: this records a payment that has just arrived.
		$this->closeCardPayment( Booking::findOrFail( $id ) );

		$booking = Booking::findOrFail( $id );

		if ( BookingStatus::isTerminal( $booking->status ) ) {
			throw new RuntimeException(
				/* translators: %s: booking status */
				esc_html( sprintf( __( 'Cannot cancel a booking with status: %s', 'solo-booking' ), $booking->status ) ),
				Response::CONFLICT // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- status code.
			);
		}

		$booking->update( [ 'status' => BookingStatus::CANCELLED ] );
		$this->slots->flushCache();

		do_action( HookName::BOOKING_CANCELLED, $booking, $byCustomer );

		if ( $byCustomer ) {
			do_action( HookName::BOOKING_CANCELLED_BY_CUSTOMER, $booking );
		}
	}

	/**
	 * Delete a booking and its unpaid payment record.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Booking id.
	 * @return void
	 * @throws ValidationException When a payment was received, because the record must be kept, or could still arrive.
	 */
	public function delete( int $id ): void {
		try {
			$this->cardPayments->close( Booking::findOrFail( $id ) );
		} catch ( PaymentGatewayException $exception ) {
			// Without its booking, money that still arrives could not be traced to anyone.
			throw new ValidationException( esc_html__( 'The card payment of this booking could not be cancelled because Stripe did not answer. Try again in a moment.', 'solo-booking' ) );
		}

		$booking = Booking::findOrFail( $id );
		$payment = $booking->payment;

		if ( $payment && $payment->status === PaymentStatus::COMPLETED ) {
			throw new ValidationException( esc_html__( 'This booking has a recorded payment. Cancel it instead to keep your payment records accurate.', 'solo-booking' ) );
		}

		DB::transaction(
			static function () use ( $booking, $payment ) {
				$booking->delete();

				if ( $payment ) {
					$payment->delete();
				}
			}
		);

		$this->slots->flushCache();
	}

	/**
	 * Stop a card payment for a booking that ends. A gateway that does not answer must not keep it
	 * from ending: a payment that arrives later is reported to the owner for a refund.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking.
	 * @return void
	 */
	private function closeCardPayment( Booking $booking ): void {
		try {
			$this->cardPayments->close( $booking );
		} catch ( PaymentGatewayException $exception ) {
			Log::error( sprintf( 'The card payment of booking %d could not be cancelled: %s', $booking->id, $exception->getMessage() ) );
		}
	}

	/**
	 * Set what is owed after the service changed. A booking that was free so far owes the deposit at
	 * the appointment.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking $booking The booking being edited.
	 * @param int     $deposit New deposit in minor units.
	 * @return int|null Id of the booking's payment; null when nothing is owed.
	 * @throws ValidationException When a payment was already received or is being made.
	 */
	private function repricePayment( Booking $booking, int $deposit ): ?int {
		// Read under the lock: a payment may have arrived since the booking was loaded.
		$payment = $booking->payment_id ? Payment::find( $booking->payment_id ) : null;

		if ( ! $payment ) {
			return $deposit > 0
				? Payment::create(
					[
						'amount' => $deposit,
						'method' => PaymentMethod::CASH,
						'status' => PaymentStatus::PENDING,
					]
				)->id
				: null;
		}

		if ( $payment->status === PaymentStatus::COMPLETED ) {
			throw new ValidationException( esc_html__( "The service can't be changed after a payment was received.", 'solo-booking' ) );
		}

		if ( $payment->awaitsCard() && BookingStatus::holdsSlot( $booking->status ) ) {
			throw new ValidationException( esc_html__( "The service can't be changed while the client can still pay by card. An unfinished card payment closes by itself after about 30 minutes.", 'solo-booking' ) );
		}

		if ( $payment->status === PaymentStatus::PENDING ) {
			$payment->update( [ 'amount' => $deposit ] );
		}

		return $payment->id;
	}

	/**
	 * Check that a booking has cash still to be collected.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking      $booking The booking.
	 * @param Payment|null $payment Its payment.
	 * @return void
	 * @throws ValidationException When there is no cash payment to collect.
	 */
	private function assertCashDue( Booking $booking, ?Payment $payment ): void {
		if ( BookingStatus::isTerminal( $booking->status ) ) {
			throw new ValidationException( esc_html__( 'A cancelled or expired booking cannot be marked as paid.', 'solo-booking' ) );
		}

		if ( ! $payment || $payment->status !== PaymentStatus::PENDING ) {
			throw new ValidationException( esc_html__( 'There is no pending payment for this booking.', 'solo-booking' ) );
		}

		if ( $payment->method === PaymentMethod::STRIPE ) {
			throw new ValidationException( esc_html__( 'Card payments are confirmed automatically once the customer has paid.', 'solo-booking' ) );
		}
	}
}
