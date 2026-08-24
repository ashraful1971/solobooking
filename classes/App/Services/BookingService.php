<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Exception;
use Stripe\Webhook;
use Throwable;
use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\Core\DB;
use Techimium\SoloBooking\Core\Log;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\Enums\PaymentMethod;
use Techimium\SoloBooking\Enums\PaymentStatus;
use Techimium\SoloBooking\Support\Pricing;

class BookingService {

	private TimezoneService $tzService;
	private SlotService $slotService;

	public function __construct( TimezoneService $tzService, SlotService $slotService ) {
		$this->tzService   = $tzService;
		$this->slotService = $slotService;
	}

	/**
	 * Create a booking from the admin panel.
	 *
	 * @return array Created booking data
	 */
	public function createFromAdmin( array $data ): array {
		$bookingType   = $this->findBookingTypeOrFail( (int) $data['booking_type_id'] );
		[$start, $end] = $this->parseSlot( $data['date'], $data['start_time'], (int) $bookingType->duration );

		$data['status']      = $data['status'] ?? BookingStatus::PENDING;
		$data['amount']      = (int) $bookingType->price;
		$data['paid_amount'] = $this->calculateDeposit( $bookingType );
		$data                = array_merge( $data, $this->scheduleFields( $start, $end ) );

		$slotDate = $data['date'];
		unset( $data['date'], $data['start_time'] );

		$bookingId = (int) $this->withSlotGuard(
			$start,
			$end,
			null,
			function () use ( $data ) {
				return Booking::query()->create( $data );
			}
		);

		do_action( 'solo_booking/booking_created', Booking::query()->find( $bookingId ) );
		$this->invalidateSlotsCache( (int) $bookingType->id, $slotDate );

		return $data;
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

		if ( $payable > 0 && ! $paymentMethod ) {
			throw new ValidationException( __( 'Payment method is required.', 'solo-booking' ) );
		}

		$this->slotService->assertBookable( $bookingType, $data['date'], $data['start_time'] );

		[$start, $end] = $this->parseSlot( $data['date'], $data['start_time'], (int) $bookingType->duration );

		$isCashPayment       = $payable > 0 && $paymentMethod === PaymentMethod::CASH;
		$awaitingCardPayment = $payable > 0 && $paymentMethod === PaymentMethod::STRIPE;
		$data['status']      = $awaitingCardPayment ? BookingStatus::PENDING : BookingStatus::APPROVED;
		$data['amount']      = (int) $bookingType->price;
		$data['paid_amount'] = $payable;
		$data                = array_merge( $data, $this->scheduleFields( $start, $end ) );

		if ( isset( $data['customer_tz'] ) ) {
			$data['customer_tz'] = sanitize_text_field( $data['customer_tz'] );
		}

		$slotDate = $data['date'];
		unset( $data['date'], $data['start_time'], $data['payment_method'] );

		$bookingId = (int) $this->withSlotGuard(
			$start,
			$end,
			null,
			function () use ( $data, $isCashPayment, $payable ) {
				$bookingId = (int) Booking::query()->create( $data );

				if ( $isCashPayment ) {
					$paymentId = (int) Payment::query()->create(
						array(
							'amount' => $payable,
							'method' => PaymentMethod::CASH,
							'status' => PaymentStatus::COMPLETED,
						)
					);
					Booking::query()->where( 'id', $bookingId )->update( array( 'payment_id' => $paymentId ) );
				}

				return $bookingId;
			}
		);

		do_action( 'solo_booking/booking_created', Booking::query()->find( $bookingId ), $awaitingCardPayment );
		$this->invalidateSlotsCache( (int) $bookingType->id, $slotDate );

		$clientSecret = null;
		if ( $awaitingCardPayment ) {
			try {
				$clientSecret = ( new PaymentProcessor( $paymentMethod ) )->create( $payable, (string) $bookingId );
			} catch ( Throwable $e ) {
				// Payment setup failed: release the held slot now instead of leaving
				// an orphan pending booking for the expiry cron to clean up later.
				Booking::query()->where( 'id', $bookingId )->update( array( 'status' => BookingStatus::EXPIRED ) );
				$this->invalidateSlotsCache( (int) $bookingType->id, $slotDate );
				throw $e;
			}
		}

		return array(
			'booking_id'    => $bookingId,
			'client_secret' => $clientSecret,
		);
	}

	/**
	 * Update a booking from the admin panel.
	 *
	 * @throws Exception
	 */
	public function updateFromAdmin( int $id, array $data ): array {
		$bookingType = $this->findBookingTypeOrFail( (int) $data['booking_type_id'] );

		$start = null;
		$end   = null;
		if ( strpos( $data['start_time'], '-' ) !== false ) {
			[$start, $end] = $this->parseSlot( $data['date'], $data['start_time'], (int) $bookingType->duration );
			$data          = array_merge( $data, $this->scheduleFields( $start, $end ) );
		}

		$slotDate = $data['date'];
		unset( $data['date'], $data['start_time'] );

		// Reprice only when the service actually changed — an ordinary edit must
		// not overwrite the financial record (e.g. a completed Stripe payment)
		// with the type's *current* price.
		$existing = Booking::query()->find( $id );
		if ( ! $existing ) {
			throw new Exception( __( 'Booking not found.', 'solo-booking' ), 404 );
		}
		if ( (int) $existing->booking_type_id !== (int) $bookingType->id ) {
			$data['amount']      = (int) $bookingType->price;
			$data['paid_amount'] = $this->calculateDeposit( $bookingType );
		} else {
			unset( $data['amount'], $data['paid_amount'] );
		}

		$this->withSlotGuard(
			$start,
			$end,
			$id,
			function () use ( $id, $data ) {
				return Booking::query()->where( 'id', $id )->update( $data );
			}
		);

		$this->invalidateSlotsCache( (int) $bookingType->id, $slotDate );

		return $data;
	}

	/**
	 * Cancel a booking.
	 *
	 * @throws Exception
	 */
	public function cancel( int $id ): void {
		$booking = Booking::query()->find( $id );
		if ( ! $booking ) {
			throw new Exception( __( 'Booking not found.', 'solo-booking' ), 404 );
		}
		if ( BookingStatus::isTerminal( $booking->status ) ) {
			/* translators: %s: booking status */
			throw new Exception( sprintf( __( 'Cannot cancel a booking with status: %s', 'solo-booking' ), $booking->status ), 409 );
		}

		Booking::query()->where( 'id', $id )->update( array( 'status' => BookingStatus::CANCELLED ) );
		$this->invalidateSlotsCache( (int) $booking->booking_type_id, substr( (string) $booking->start_local, 0, 10 ) );

		do_action( 'solo_booking/booking_cancelled', $booking );
	}

	/**
	 * Handle an incoming Stripe webhook.
	 *
	 * @throws \UnexpectedValueException|\Stripe\Exception\SignatureVerificationException
	 */
	public function handleWebhook( string $payload, string $signature ): void {
		$secret = (string) ( Option::get( 'stripe_webhook_secret' ) ?? '' );
		if ( '' === $secret ) {
			throw new \UnexpectedValueException( 'Webhook secret is not configured.' );
		}
		$event = Webhook::constructEvent( $payload, $signature, $secret );

		if ( $event->type === 'payment_intent.succeeded' ) {
			$intent  = $event->data->object;
			$booking = Booking::query()->find( $intent['metadata']['order_id'] );

			if ( ! $booking || $booking->status === BookingStatus::APPROVED ) {
				return;
			}

			$existing = Payment::query()->where( 'transaction_id', $intent['id'] )->first();
			if ( $existing ) {
				return;
			}

			$paymentData = array(
				'amount'         => (int) $intent['amount'],
				'method'         => PaymentMethod::STRIPE,
				'transaction_id' => $intent['id'],
				'status'         => PaymentStatus::COMPLETED,
				'data'           => wp_json_encode( $intent ),
			);

			$utc   = new DateTimeZone( 'UTC' );
			$start = new DateTimeImmutable( (string) $booking->start_utc, $utc );
			$end   = new DateTimeImmutable( (string) $booking->end_utc, $utc );

			try {
				$paymentId = $this->withSlotGuard(
					$start,
					$end,
					(int) $booking->id,
					function () use ( $intent, $paymentData ) {
						$paymentId = Payment::query()->create( $paymentData );

						Booking::query()->where( 'id', $intent['metadata']['order_id'] )->update(
							array(
								'payment_id' => $paymentId,
								'status'     => BookingStatus::APPROVED,
							)
						);

						return $paymentId;
					}
				);

				do_action( 'solo_booking/payment_completed', $booking, $paymentId );
			} catch ( Exception $e ) {
				// The slot this booking held has since been reclaimed by another booking (e.g.
				// this booking expired or was cancelled before the webhook arrived). The charge
				// already succeeded on Stripe's side, so the payment is still recorded — the
				// booking is rejected instead of approved into a conflicting slot, and the owner
				// is notified to reconcile it manually (refund or offer a different slot).
				$paymentId = DB::transaction(
					function () use ( $booking, $paymentData ) {
						$paymentId = Payment::query()->create( $paymentData );

						Booking::query()->where( 'id', $booking->id )->update(
							array(
								'payment_id' => $paymentId,
								'status'     => BookingStatus::REJECTED,
							)
						);

						return $paymentId;
					}
				);

				// Fired instead of `solo_booking/payment_completed` when a webhook's approval
				// conflicts with a slot reclaimed by another booking. Payload: the (now rejected)
				// booking and the id of the payment recorded against it, for manual reconciliation.
				do_action( 'solo_booking/payment_conflict', $booking, $paymentId );
			}
		}

		if ( $event->type === 'payment_intent.payment_failed' ) {
			$booking = Booking::query()->find( $event->data->object['metadata']['order_id'] ?? 0 );
			if ( $booking && $booking->status === BookingStatus::PENDING ) {
				Booking::query()->where( 'id', $booking->id )->update( array( 'status' => BookingStatus::REJECTED ) );
			}
		}

		if ( $event->type === 'charge.refunded' ) {
			Payment::query()
				->where( 'transaction_id', $event->data->object['payment_intent'] )
				->update( array( 'status' => PaymentStatus::REFUNDED ) );
		}
	}

	// ── Private helpers ───────────────────────────────────────────────────────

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
			throw new ValidationException( __( 'Invalid or unavailable time slot.', 'solo-booking' ) );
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
	private function withSlotGuard( ?DateTimeImmutable $start, ?DateTimeImmutable $end, ?int $excludeId, callable $write ) {
		return DB::withLock(
			'booking',
			5,
			function () use ( $start, $end, $excludeId, $write ) {
				return DB::transaction(
					function () use ( $start, $end, $excludeId, $write ) {
						if ( $start !== null && $end !== null ) {
							$this->assertSlotAvailable( $start, $end, $excludeId );
						}

						return $write();
					}
				);
			}
		);
	}

	/** @throws Exception */
	private function assertSlotAvailable( DateTimeImmutable $start, DateTimeImmutable $end, ?int $excludeId = null ): void {
		if ( Booking::isBooked( $start, $end, $excludeId ) ) {
			throw new Exception( __( 'This time slot is already booked.', 'solo-booking' ), 409 );
		}

		if ( ScheduleException::overlapsBlock( $start, $end ) ) {
			throw new Exception( __( 'This time slot is unavailable.', 'solo-booking' ), 409 );
		}
	}

	private function invalidateSlotsCache( int $bookingTypeId, string $date ): void {
		$d = new DateTimeImmutable( $date, $this->tzService->getBusinessTimezone() );
		delete_transient( "sb_slots_{$bookingTypeId}_{$d->format('Y')}_{$d->format('n')}" );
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
	private function findBookingTypeOrFail( int $id ): object {
		$bookingType = BookingType::query()->find( $id );

		if ( ! $bookingType ) {
			throw new ValidationException( __( 'Booking type not found.', 'solo-booking' ) );
		}

		return $bookingType;
	}
}
