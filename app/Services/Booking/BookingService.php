<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Exception;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Exceptions\SlotUnavailableException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\App\Services\Payment\PaymentProcessor;
use Techimium\SoloBooking\App\Services\Payment\PaymentSettings;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Pricing;
use Techimium\SoloBooking\Core\Database\DB;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Throwable;

class BookingService {

	private TimezoneService $tzService;
	private SlotService $slotService;
	private PaymentSettings $paymentSettings;

	public function __construct( TimezoneService $tzService, SlotService $slotService, PaymentSettings $paymentSettings ) {
		$this->tzService       = $tzService;
		$this->slotService     = $slotService;
		$this->paymentSettings = $paymentSettings;
	}

	/**
	 * Create a booking from the admin panel. The owner may book any slot the
	 * business offers; it is confirmed straight away, and the deposit is either
	 * recorded as received in cash or left pending.
	 *
	 * @return Booking The stored booking
	 */
	public function createFromAdmin( array $data ): Booking {
		$bookingType = $this->findBookingTypeOrFail( (int) $data['booking_type_id'] );
		$startTime   = $this->normalizeStart( (string) $data['start_time'] );

		$this->slotService->assertBookable( $bookingType, $data['date'], $startTime );

		[$start, $end] = $this->parseSlot( $data['date'], $startTime, (int) $bookingType->duration );

		$payable        = $this->calculateDeposit( $bookingType );
		$paid           = ( $data['payment_status'] ?? 'unpaid' ) === 'paid';
		$notifyCustomer = ! empty( $data['notify_customer'] );

		$data['status']      = $data['status'] ?? BookingStatus::APPROVED;
		$data['amount']      = (int) $bookingType->price;
		$data['paid_amount'] = $paid ? $payable : 0;
		$data                = array_merge( $data, $this->scheduleFields( $start, $end ) );

		unset( $data['date'], $data['start_time'], $data['payment_status'], $data['notify_customer'] );

		$payment = null;
		$booking = $this->withSlotGuard(
			$start,
			$end,
			null,
			$this->slotService->bufferMinutes( $bookingType ),
			function () use ( $data, $payable, $paid, &$payment ) {
				if ( $payable > 0 ) {
					$payment            = Payment::create(
						array(
							'amount' => $payable,
							'method' => PaymentMethod::CASH,
							'status'  => $paid ? PaymentStatus::COMPLETED : PaymentStatus::PENDING,
							'paid_at' => $paid ? gmdate( 'Y-m-d H:i:s' ) : null,
						)
					);
					$data['payment_id'] = $payment->id;
				}

				return Booking::create( $data );
			}
		);

		do_action(
			'solo_booking/booking_created',
			$booking,
			false,
			array(
				'source'          => 'admin',
				'notify_customer' => $notifyCustomer,
			)
		);

		if ( $paid && $payment ) {
			do_action( 'solo_booking/booking_paid', $booking, $payment );
		}

		$this->slotService->flushCache();

		return $booking;
	}

	/**
	 * The owner confirms they received a pending (cash) payment.
	 *
	 * @throws ValidationException
	 */
	public function markPaid( int $id ): Booking {
		Booking::findOrFail( $id );

		// Checked on rows read inside the booking lock, so a concurrent cancel, webhook or
		// second click sees the outcome of this one.
		$payment = $this->withSlotGuard(
			null,
			null,
			null,
			0,
			static function () use ( $id ) {
				$booking = Booking::findOrFail( $id );
				$payment = $booking->payment;

				if ( BookingStatus::isTerminal( $booking->status ) ) {
					throw new ValidationException( esc_html__( 'A cancelled or expired booking cannot be marked as paid.', 'solo-booking' ) );
				}

				if ( ! $payment || PaymentStatus::PENDING !== $payment->status ) {
					throw new ValidationException( esc_html__( 'There is no pending payment for this booking.', 'solo-booking' ) );
				}

				if ( PaymentMethod::STRIPE === $payment->method ) {
					throw new ValidationException( esc_html__( 'Card payments are confirmed automatically once the customer has paid.', 'solo-booking' ) );
				}

				$payment->update(
					array(
						'status'  => PaymentStatus::COMPLETED,
						'paid_at' => gmdate( 'Y-m-d H:i:s' ),
					)
				);
				$booking->update(
					array(
						'status'      => BookingStatus::APPROVED,
						'paid_amount' => $payment->amount,
					)
				);

				return $payment;
			}
		);

		$booking = Booking::findOrFail( $id );

		do_action( 'solo_booking/booking_paid', $booking, $payment );

		return $booking;
	}

	/**
	 * Create a booking from the public booking form.
	 *
	 * @return array{booking_id: int, client_secret: string|null}
	 * @throws ValidationException
	 */
	public function createFromPublic( array $data ): array {
		$bookingType   = $this->findBookingTypeOrFail( (int) $data['booking_type_id'] );
		$payable       = $this->calculateDeposit( $bookingType );
		$paymentMethod = $data['payment_method'] ?? null;

		if ( $payable > 0 ) {
			if ( ! $paymentMethod ) {
				throw new ValidationException( esc_html__( 'Payment method is required.', 'solo-booking' ) );
			}

			$this->assertPaymentMethodOffered( (string) $paymentMethod );

			if ( PaymentMethod::STRIPE === $paymentMethod && $payable < PaymentSettings::MIN_CARD_CHARGE ) {
				throw new ValidationException( esc_html__( 'Card payment is not available for this amount. Please choose to pay at the appointment.', 'solo-booking' ) );
			}
		}

		$this->slotService->assertBookable( $bookingType, $data['date'], $data['start_time'] );

		[$start, $end] = $this->parseSlot( $data['date'], $data['start_time'], (int) $bookingType->duration );

		$awaitingCardPayment = $payable > 0 && $paymentMethod === PaymentMethod::STRIPE;
		$data['status']      = $awaitingCardPayment ? BookingStatus::PENDING : BookingStatus::APPROVED;
		$data['amount']      = (int) $bookingType->price;
		$data['paid_amount'] = 0;
		$data                = array_merge( $data, $this->scheduleFields( $start, $end ) );

		if ( isset( $data['customer_tz'] ) ) {
			$data['customer_tz'] = sanitize_text_field( $data['customer_tz'] );
		}

		unset( $data['date'], $data['start_time'], $data['payment_method'] );

		$paymentId = null;
		$booking   = $this->withSlotGuard(
			$start,
			$end,
			null,
			$this->slotService->bufferMinutes( $bookingType ),
			function () use ( $data, $payable, $paymentMethod, &$paymentId ) {
				if ( $payable > 0 ) {
					// The payment row records what is owed; it only becomes COMPLETED
					// once the money is actually received (Stripe webhook, or the owner
					// collecting cash).
					$paymentId          = Payment::create(
						array(
							'amount' => $payable,
							'method' => $paymentMethod,
							'status' => PaymentStatus::PENDING,
						)
					)->id;
					$data['payment_id'] = $paymentId;
				}

				return Booking::create( $data );
			}
		);
		$bookingId = $booking->id;

		do_action( 'solo_booking/booking_created', $booking, $awaitingCardPayment );
		$this->slotService->flushCache();

		$clientSecret = null;
		if ( $awaitingCardPayment ) {
			try {
				$intent       = ( new PaymentProcessor( $paymentMethod ) )->create( $payable, (string) $bookingId );
				$clientSecret = $intent['client_secret'];
				Payment::findOrFail( $paymentId )->update( array( 'transaction_id' => $intent['id'] ) );
			} catch ( Throwable $e ) {
				// Payment setup failed: release the held slot now instead of leaving
				// an orphan pending booking for the expiry cron to clean up later.
				$booking->update( array( 'status' => BookingStatus::EXPIRED ) );
				Payment::findOrFail( $paymentId )->update( array( 'status' => PaymentStatus::REJECTED ) );
				$this->slotService->flushCache();
				throw $e;
			}
		}

		$iso = static function ( $utc ): string {
			return str_replace( ' ', 'T', (string) $utc ) . 'Z';
		};

		return array(
			'booking_id'    => $bookingId,
			'client_secret' => $clientSecret,
			'status'        => $booking->status,
			'start_utc'     => $iso( $booking->start_utc ),
			'end_utc'       => $iso( $booking->end_utc ),
		);
	}

	/**
	 * Update a booking from the admin panel.
	 *
	 */
	public function updateFromAdmin( int $id, array $data ): Booking {
		$bookingType = $this->findBookingTypeOrFail( (int) $data['booking_type_id'] );
		$existing    = Booking::findOrFail( $id );
		$startTime   = $this->normalizeStart( (string) $data['start_time'] );

		[$start, $end] = $this->parseSlot( $data['date'], $startTime, (int) $bookingType->duration );

		$serviceChanged = (int) $existing->booking_type_id !== (int) $bookingType->id;
		$times          = $this->scheduleFields( $start, $end );
		$rescheduled    = $times['start_utc'] !== $existing->start_utc || $times['end_utc'] !== $existing->end_utc;

		// The unchanged slot is re-offered by the picker, so only a move or a new service is checked.
		if ( $rescheduled || $serviceChanged ) {
			$this->slotService->assertBookable( $bookingType, $data['date'], $startTime, $id );
		}

		$data = array_merge( $data, $times );
		unset( $data['date'], $data['start_time'], $data['payment_status'], $data['notify_customer'] );

		if ( $rescheduled ) {
			$data['reminder_sent_at'] = null;
		}

		// Reprice only when the service actually changed — an ordinary edit must
		// not overwrite the financial record with the type's *current* price.
		if ( $serviceChanged ) {
			$data['amount'] = (int) $bookingType->price;
		} else {
			unset( $data['amount'] );
		}

		// paid_amount only ever reflects a payment that was actually received.
		unset( $data['paid_amount'] );

		$previousStart = $existing->start_local;
		$deposit       = $this->calculateDeposit( $bookingType );

		$this->withSlotGuard(
			$start,
			$end,
			$id,
			$this->slotService->bufferMinutes( $bookingType ),
			function () use ( $existing, $data, $serviceChanged, $deposit ) {
				if ( $serviceChanged && $existing->payment_id ) {
					$payment = Payment::query()->where( 'id', (int) $existing->payment_id )->first();
					if ( $payment && PaymentStatus::COMPLETED === $payment->status ) {
						throw new ValidationException( esc_html__( "The service can't be changed after a payment was received.", 'solo-booking' ) );
					}
					if ( $payment && PaymentStatus::PENDING === $payment->status ) {
						$payment->update( array( 'amount' => $deposit ) );
					}
				}
				return $existing->update( $data );
			}
		);

		$this->slotService->flushCache();

		if ( $rescheduled && BookingStatus::APPROVED === $existing->status ) {
			do_action( 'solo_booking/booking_rescheduled', $existing, $previousStart );
		}

		return $existing;
	}

	/**
	 * Cancel a booking.
	 *
	 * @throws Exception
	 */
	public function cancel( int $id, bool $byCustomer = false ): void {
		$booking = Booking::findOrFail( $id );
		if ( BookingStatus::isTerminal( $booking->status ) ) {
			/* translators: %s: booking status */
			throw new Exception( esc_html( sprintf( __( 'Cannot cancel a booking with status: %s', 'solo-booking' ), $booking->status ) ), 409 );
		}

		$booking->update( array( 'status' => BookingStatus::CANCELLED ) );
		$this->slotService->flushCache();

		do_action( 'solo_booking/booking_cancelled', $booking, $byCustomer );

		if ( $byCustomer ) {
			do_action( 'solo_booking/booking_cancelled_by_customer', $booking );
		}
	}

	public function delete( int $id ): void {
		$booking = Booking::findOrFail( $id );
		$payment = $booking->payment_id ? Payment::find( (int) $booking->payment_id ) : null;

		if ( $payment && PaymentStatus::COMPLETED === $payment->status ) {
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

		$this->slotService->flushCache();
	}

	// ── Private helpers ───────────────────────────────────────────────────────

	/** @throws ValidationException */
	private function assertPaymentMethodOffered( string $paymentMethod ): void {
		if ( $paymentMethod === PaymentMethod::CASH && ! $this->paymentSettings->acceptsCash() ) {
			throw new ValidationException( esc_html__( 'Cash payments are not accepted.', 'solo-booking' ) );
		}

		if ( $paymentMethod === PaymentMethod::STRIPE && ! $this->paymentSettings->acceptsCard() ) {
			throw new ValidationException( esc_html__( 'Card payments are not available.', 'solo-booking' ) );
		}
	}

	/** Accepts "H:i" as well as the "H:i:s" the slot grid uses. */
	private function normalizeStart( string $startTime ): string {
		return preg_match( '/^\d{2}:\d{2}$/', $startTime ) ? $startTime . ':00' : $startTime;
	}

	/**
	 * Resolve a slot's start (from the "HH:MM:SS-..." string) in the business
	 * timezone and derive its end from the booking-type duration. The client's
	 * end value is intentionally ignored so the duration is always authoritative,
	 * and a non-existent (DST gap) start time is rejected.
	 *
	 * @return array{0: DateTimeImmutable, 1: DateTimeImmutable}
	 * @throws ValidationException
	 */
	private function parseSlot( string $date, string $slotString, int $durationMinutes ): array {
		$startTime = explode( '-', $slotString, 2 )[0];
		$start     = $this->tzService->parseWallTime( $date, $startTime );

		if ( $start === null ) {
			throw new ValidationException( esc_html__( 'Invalid or unavailable time slot.', 'solo-booking' ) );
		}

		return array( $start, $start->modify( "+{$durationMinutes} minute" ) );
	}

	/**
	 * Serialize a slot's start/end into the booking's local + UTC columns, plus
	 * the business timezone they were captured in. Centralized so wall-clock →
	 * UTC conversion for storage happens in exactly one place.
	 *
	 * @return array<string, string>
	 */
	private function scheduleFields( DateTimeImmutable $start, DateTimeImmutable $end ): array {
		$utc = new DateTimeZone( 'UTC' );

		return array(
			'start_local' => $start->format( 'Y-m-d H:i:s' ),
			'end_local'   => $end->format( 'Y-m-d H:i:s' ),
			'start_utc'   => $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'end_utc'     => $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'business_tz' => $this->tzService->getBusinessTimezone()->getName(),
		);
	}

	/**
	 * Run a slot conflict-check and the write atomically, serialized against other
	 * booking writes by an advisory lock so two requests can never claim the same
	 * time. When $start/$end are null only the write runs (e.g. a non-time update).
	 *
	 * @return mixed
	 */
	public function withSlotGuard( ?DateTimeImmutable $start, ?DateTimeImmutable $end, ?int $excludeId, int $bufferMinutes, callable $write ) {
		return DB::withLock(
			'booking',
			5,
			function () use ( $start, $end, $excludeId, $bufferMinutes, $write ) {
				return DB::transaction(
					function () use ( $start, $end, $excludeId, $bufferMinutes, $write ) {
						if ( $start !== null && $end !== null ) {
							$this->assertSlotAvailable( $start, $end, $excludeId, $bufferMinutes );
						}

						return $write();
					}
				);
			}
		);
	}

	/** @throws Exception */
	private function assertSlotAvailable( DateTimeImmutable $start, DateTimeImmutable $end, ?int $excludeId, int $bufferMinutes ): void {
		if ( Booking::isBooked( $start, $end, $excludeId, $bufferMinutes, $this->slotService->defaultBufferMinutes() ) ) {
			throw new SlotUnavailableException( esc_html__( 'This time slot is already booked.', 'solo-booking' ) );
		}

		if ( ScheduleException::overlapsBlock( $start, $end ) ) {
			throw new SlotUnavailableException( esc_html__( 'This time slot is unavailable.', 'solo-booking' ) );
		}
	}

	private function calculateDeposit( object $bookingType ): int {
		return Pricing::deposit(
			(int) $bookingType->price,
			(string) $bookingType->deposit_type,
			(int) $bookingType->deposit_amount
		);
	}

	/**
	 * Request-layer validation already rejects an unknown booking_type_id before this
	 * runs, so this only guards the narrow race where the type is deleted between
	 * validation and this call — turning it into a clean 4xx instead of a null-dereference
	 * Error.
	 *
	 * @throws ValidationException
	 */
	private function findBookingTypeOrFail( int $id ): BookingType {
		$bookingType = BookingType::find( $id );

		if ( ! $bookingType ) {
			throw new ValidationException( esc_html__( 'Service not found.', 'solo-booking' ) );
		}

		return $bookingType;
	}
}
