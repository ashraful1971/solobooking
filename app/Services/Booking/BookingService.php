<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use RuntimeException;
use Techimium\SoloBooking\App\Constants\BookingSource;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\CancelledBy;
use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentPurpose;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\DTOs\AdminBookingData;
use Techimium\SoloBooking\App\Exceptions\PaymentGatewayException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Payment\CardPayments;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Questions;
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

		$deposit  = $bookingType->deposit();
		$currency = BusinessProfile::currency();
		$payment  = null;
		$columns  = array_merge(
			[ 'status' => BookingStatus::APPROVED ],
			$data->columns(),
			$slot->columns(),
			[
				'service_name' => $bookingType->name,
				'amount'       => $bookingType->price,
				'currency'     => $currency,
				'source'       => BookingSource::ADMIN,
				'answers'      => Questions::answer( $bookingType->questions ?? [], $data->answers ?? [] ),
			]
		);

		$booking = $this->guard->claim(
			$slot,
			$this->slots->bufferMinutes( $bookingType ),
			static function () use ( $columns, $data, $deposit, $currency, &$payment ) {
				$booking = Booking::create( $columns );

				if ( $deposit > 0 ) {
					$payment = Payment::create(
						[
							'booking_id' => $booking->id,
							'purpose'    => PaymentPurpose::whenBooking( $deposit, $booking->amount ),
							'amount'     => $deposit,
							'currency'   => $currency,
							'method'     => PaymentMethod::CASH,
							'status'     => $data->paid ? PaymentStatus::COMPLETED : PaymentStatus::PENDING,
							'paid_at'    => $data->paid ? gmdate( 'Y-m-d H:i:s' ) : null,
						]
					);
					$booking->updatePaidAmount();
				}

				return $booking;
			}
		);

		do_action(
			HookName::BOOKING_CREATED,
			$booking,
			false,
			[
				'source'          => BookingSource::ADMIN,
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
	 * Edit a booking. Moving it re-arms the reminder. Its service is fixed: another one means another
	 * price and length, so it is a new booking.
	 *
	 * @since 1.0.0
	 *
	 * @param int              $id   Booking id.
	 * @param AdminBookingData $data What the owner entered.
	 * @return Booking
	 * @throws ValidationException When the time is not offered, or the service is another one.
	 */
	public function updateFromAdmin( int $id, AdminBookingData $data ): Booking {
		$booking = Booking::findOrFail( $id );

		if ( $booking->booking_type_id !== $data->bookingTypeId ) {
			throw new ValidationException( esc_html__( 'The service of a booking can’t be changed. Cancel this booking and add a new one instead.', 'solo-booking' ) );
		}

		$bookingType   = BookingType::findOrInvalid( $data->bookingTypeId );
		$slot          = $this->slots->resolve( $bookingType, $data->date, $data->startTime );
		$columns       = array_merge( $data->columns(), $slot->columns() );
		$rescheduled   = $columns['start_utc'] !== $booking->start_utc || $columns['end_utc'] !== $booking->end_utc;
		$previousStart = $booking->start_local;

		if ( $data->answers !== null ) {
			$columns['answers'] = Questions::answer( $bookingType->questions ?? [], $data->answers, $booking->answers ?? [] );
		}

		// The unchanged slot is re-offered by the picker, so only a move is checked.
		if ( $rescheduled ) {
			$this->slots->assertBookable( $bookingType, $slot, $id );
			$columns['reminder_sent_at'] = null;
		}

		if ( $data->status !== null && $data->status !== $booking->status ) {
			$columns = array_merge( $columns, $this->cancellation( $data->status, CancelledBy::OWNER ) );
		}

		if ( $data->status !== null && BookingStatus::isTerminal( $data->status ) ) {
			$this->closeCardPayment( $booking );
		}

		$this->guard->claim(
			$slot,
			$this->slots->bufferMinutes( $bookingType ),
			static fn () => $booking->update( $columns ),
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
				$booking->update( [ 'status' => BookingStatus::APPROVED ] );
				$booking->updatePaidAmount();

				return $payment;
			}
		);

		$booking = Booking::findOrFail( $id );

		do_action( HookName::BOOKING_PAID, $booking, $payment );

		return $booking;
	}

	/**
	 * Record what was left of the price as received in cash.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Id of the record.
	 * @return Booking
	 * @throws ValidationException When nothing is owed.
	 */
	public function recordBalance( int $id ): Booking {
		// Read inside the lock, so a second click finds nothing owed.
		$payment = $this->guard->run(
			static function () use ( $id ) {
				$booking = Booking::findOrFail( $id );
				$balance = $booking->balanceDue();

				if ( $balance === 0 ) {
					throw new ValidationException( esc_html__( 'There is no balance to record for this booking.', 'solo-booking' ) );
				}

				$payment = Payment::create(
					[
						'booking_id' => $booking->id,
						'purpose'    => $balance < $booking->amount ? PaymentPurpose::BALANCE : PaymentPurpose::FULL,
						'amount'     => $balance,
						'currency'   => $booking->currency,
						'method'     => PaymentMethod::CASH,
						'status'     => PaymentStatus::COMPLETED,
						'paid_at'    => gmdate( 'Y-m-d H:i:s' ),
					]
				);
				$booking->updatePaidAmount();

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

		$booking->update(
			array_merge(
				[ 'status' => BookingStatus::CANCELLED ],
				$this->cancellation( BookingStatus::CANCELLED, $byCustomer ? CancelledBy::CUSTOMER : CancelledBy::OWNER )
			)
		);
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

		$this->guard->run(
			static function () use ( $id ) {
				$booking = Booking::findOrFail( $id );

				if ( ! $booking->canBeDeleted() ) {
					throw new ValidationException( esc_html__( 'This booking has a recorded payment. Cancel it instead to keep your payment records accurate.', 'solo-booking' ) );
				}

				Payment::query()->where( 'booking_id', $id )->delete();
				$booking->delete();
			}
		);

		$this->slots->flushCache();
	}

	/**
	 * Get the columns that say when and by whom a booking was cancelled, for its new status. A booking that
	 * is confirmed again loses them.
	 *
	 * @since 1.0.0
	 *
	 * @param string $status New status of the booking.
	 * @param string $by     One of the CancelledBy constants.
	 * @return array<string,string|null>
	 */
	private function cancellation( string $status, string $by ): array {
		if ( $status === BookingStatus::CANCELLED ) {
			return [
				'cancelled_at' => gmdate( 'Y-m-d H:i:s' ),
				'cancelled_by' => $by,
			];
		}

		return BookingStatus::holdsSlot( $status ) ? [
			'cancelled_at' => null,
			'cancelled_by' => null,
		] : [];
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
