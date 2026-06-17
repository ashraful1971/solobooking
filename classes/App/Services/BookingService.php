<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

use DateTimeImmutable;
use DateTimeZone;
use Exception;
use Stripe\Webhook;
use Throwable;
use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\Payment as PaymentModel;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\Core\DB;
use Techimium\SoloBooking\Core\Log;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\Enums\PaymentMethod;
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
		$bookingType   = BookingType::query()->find( (int) $data['booking_type_id'] );
		[$start, $end] = $this->parseSlot( $data['date'], $data['start_time'], (int) $bookingType->duration );

		$utc = new DateTimeZone( 'UTC' );

		$data['status']      = $data['status'] ?? BookingStatus::PENDING;
		$data['amount']      = (int) $bookingType->price;
		$data['paid_amount'] = $this->calculateDeposit( $bookingType );
		$data['start_local'] = $start->format( 'Y-m-d H:i:s' );
		$data['end_local']   = $end->format( 'Y-m-d H:i:s' );
		$data['start_utc']   = $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
		$data['end_utc']     = $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
		$data['business_tz'] = $this->tzService->getBusinessTimezone()->getName();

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
		$this->invalidateSlotsCache( $bookingType->id, $slotDate );

		return $data;
	}

	/**
	 * Create a booking from the public booking form.
	 *
	 * @return array{booking_id: int, client_secret: string|null}
	 * @throws ValidationException
	 */
	public function createFromPublic( array $data ): array {
		$bookingType   = BookingType::query()->find( (int) $data['booking_type_id'] );
		$payable       = $this->calculateDeposit( $bookingType );
		$paymentMethod = $data['payment_method'] ?? null;

		if ( $payable > 0 && ! $paymentMethod ) {
			throw new ValidationException( 'Payment method is required.' );
		}

		$this->slotService->assertBookable( $bookingType, $data['date'], $data['start_time'] );

		[$start, $end] = $this->parseSlot( $data['date'], $data['start_time'], (int) $bookingType->duration );

		$utc = new DateTimeZone( 'UTC' );

		$data['status']      = $payable > 0 ? BookingStatus::PENDING : BookingStatus::APPROVED;
		$data['amount']      = (int) $bookingType->price;
		$data['paid_amount'] = $payable;
		$data['start_local'] = $start->format( 'Y-m-d H:i:s' );
		$data['end_local']   = $end->format( 'Y-m-d H:i:s' );
		$data['start_utc']   = $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
		$data['end_utc']     = $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
		$data['business_tz'] = $this->tzService->getBusinessTimezone()->getName();

		if ( isset( $data['customer_tz'] ) ) {
			$data['customer_tz'] = sanitize_text_field( $data['customer_tz'] );
		}

		$slotDate = $data['date'];
		unset( $data['date'], $data['start_time'], $data['payment_method'] );

		$bookingId = (int) $this->withSlotGuard(
			$start,
			$end,
			null,
			function () use ( $data ) {
				return Booking::query()->create( $data );
			}
		);

		do_action( 'solo_booking/booking_created', Booking::query()->find( $bookingId ) );
		$this->invalidateSlotsCache( $bookingType->id, $slotDate );

		$clientSecret = null;
		if ( $payable > 0 && $paymentMethod !== PaymentMethod::CASH ) {
			try {
				$clientSecret = ( new Payment( $paymentMethod ) )->create( $payable, (string) $bookingId );
			} catch ( Throwable $e ) {
				// Payment setup failed: release the held slot now instead of leaving
				// an orphan pending booking for the expiry cron to clean up later.
				Booking::query()->where( 'id', $bookingId )->update( array( 'status' => BookingStatus::EXPIRED ) );
				$this->invalidateSlotsCache( $bookingType->id, $slotDate );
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
		$bookingType = BookingType::query()->find( (int) $data['booking_type_id'] );

		$start = null;
		$end   = null;
		if ( strpos( $data['start_time'], '-' ) !== false ) {
			[$start, $end] = $this->parseSlot( $data['date'], $data['start_time'], (int) $bookingType->duration );

			$utc = new DateTimeZone( 'UTC' );

			$data['start_local'] = $start->format( 'Y-m-d H:i:s' );
			$data['end_local']   = $end->format( 'Y-m-d H:i:s' );
			$data['start_utc']   = $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
			$data['end_utc']     = $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
			$data['business_tz'] = $this->tzService->getBusinessTimezone()->getName();
		}

		$slotDate = $data['date'];
		unset( $data['date'], $data['start_time'] );

		$data['amount']      = (int) $bookingType->price;
		$data['paid_amount'] = $this->calculateDeposit( $bookingType );

		$this->withSlotGuard(
			$start,
			$end,
			$id,
			function () use ( $id, $data ) {
				return Booking::query()->where( 'id', $id )->update( $data );
			}
		);

		$this->invalidateSlotsCache( $bookingType->id, $slotDate );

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
			throw new Exception( 'Booking not found.', 404 );
		}
		if ( BookingStatus::isFinal( $booking->status ) ) {
			throw new Exception( 'Cannot cancel a booking with status: ' . $booking->status, 409 );
		}

		Booking::query()->where( 'id', $id )->update( array( 'status' => BookingStatus::CANCELLED ) );
		$this->invalidateSlotsCache( $booking->booking_type_id, substr( (string) $booking->start_local, 0, 10 ) );

		do_action( 'solo_booking/booking_cancelled', $booking );
	}

	/**
	 * Handle an incoming Stripe webhook.
	 *
	 * @throws \UnexpectedValueException|\Stripe\Exception\SignatureVerificationException
	 */
	public function handleWebhook( string $payload, string $signature ): void {
		$secret = Option::get( 'stripe_webhook_secret' );
		$event  = Webhook::constructEvent( $payload, $signature, $secret );

		if ( $event->type === 'payment_intent.succeeded' ) {
			$intent  = $event->data->object;
			$booking = Booking::query()->find( $intent['metadata']['order_id'] );

			if ( ! $booking || $booking->status === BookingStatus::APPROVED ) {
				return;
			}

			$existing = PaymentModel::query()->where( 'transaction_id', $intent['id'] )->first();
			if ( $existing ) {
				return;
			}

			$paymentId = DB::transaction(
				function () use ( $intent ) {
					$paymentId = PaymentModel::query()->create(
						array(
							'amount'         => (int) $intent['amount'],
							'method'         => PaymentMethod::STRIPE,
							'transaction_id' => $intent['id'],
							'status'         => 'completed',
							'data'           => wp_json_encode( $intent ),
						)
					);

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
		}

		if ( $event->type === 'payment_intent.payment_failed' ) {
			$booking = Booking::query()->find( $event->data->object['metadata']['order_id'] ?? 0 );
			if ( $booking && $booking->status === BookingStatus::PENDING ) {
				Booking::query()->where( 'id', $booking->id )->update( array( 'status' => BookingStatus::REJECTED ) );
			}
		}

		if ( $event->type === 'charge.refunded' ) {
			PaymentModel::query()
				->where( 'transaction_id', $event->data->object['payment_intent'] )
				->update( array( 'status' => 'refunded' ) );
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
			throw new ValidationException( 'Invalid or unavailable time slot.' );
		}

		return array( $start, $start->modify( "+{$durationMinutes} minute" ) );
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
			throw new Exception( 'This time slot is already booked.', 409 );
		}

		if ( ScheduleException::overlapsBlock( $start, $end ) ) {
			throw new Exception( 'This time slot is unavailable.', 409 );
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
}
