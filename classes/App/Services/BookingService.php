<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

use DateTimeImmutable;
use DateTimeZone;
use Exception;
use InvalidArgumentException;
use Stripe\Webhook;
use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\Payment as PaymentModel;
use Techimium\SoloBooking\Core\Log;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\Enums\PaymentMethod;

class BookingService {

	private TimezoneService $tzService;

	public function __construct( TimezoneService $tzService ) {
		$this->tzService = $tzService;
	}

	/**
	 * Create a booking from the admin panel.
	 *
	 * @return array Created booking data
	 */
	public function createFromAdmin( array $data ): array {
		$bookingType   = BookingType::query()->find( (int) $data['booking_type_id'] );
		[$start, $end] = $this->parseSlot( $data['date'], $data['start_time'] );

		$this->assertSlotAvailable( $start, $end );

		$utc = new DateTimeZone( 'UTC' );

		$data['status']      = $data['status'] ?? BookingStatus::PENDING;
		$data['amount']      = $bookingType->price;
		$data['paid_amount'] = $this->calculateDeposit( $bookingType );
		$data['start_local'] = $start->format( 'Y-m-d H:i:s' );
		$data['end_local']   = $end->format( 'Y-m-d H:i:s' );
		$data['start_utc']   = $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
		$data['end_utc']     = $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
		$data['business_tz'] = $this->tzService->getBusinessTimezone()->getName();

		$slotDate = $data['date'];
		unset( $data['date'], $data['start_time'] );

		$bookingId = Booking::query()->create( $data );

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

		[$start, $end] = $this->parseSlot( $data['date'], $data['start_time'] );
		$this->assertSlotAvailable( $start, $end );

		$utc = new DateTimeZone( 'UTC' );

		$data['status']      = $payable > 0 ? BookingStatus::PENDING : BookingStatus::APPROVED;
		$data['amount']      = $bookingType->price;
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

		$bookingId = Booking::query()->create( $data );

		do_action( 'solo_booking/booking_created', Booking::query()->find( $bookingId ) );
		$this->invalidateSlotsCache( $bookingType->id, $slotDate );

		$clientSecret = null;
		if ( $payable > 0 && $paymentMethod !== PaymentMethod::CASH ) {
			$clientSecret = ( new Payment( $paymentMethod ) )->create( $payable, (string) $bookingId );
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

		$startEndArray = explode( '-', $data['start_time'], 2 );
		if ( count( $startEndArray ) > 1 ) {
			[$start, $end] = $this->parseSlot( $data['date'], $data['start_time'] );
			$this->assertSlotAvailable( $start, $end, $id );

			$utc = new DateTimeZone( 'UTC' );

			$data['start_local'] = $start->format( 'Y-m-d H:i:s' );
			$data['end_local']   = $end->format( 'Y-m-d H:i:s' );
			$data['start_utc']   = $start->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
			$data['end_utc']     = $end->setTimezone( $utc )->format( 'Y-m-d H:i:s' );
			$data['business_tz'] = $this->tzService->getBusinessTimezone()->getName();
		}

		$slotDate = $data['date'];
		unset( $data['date'], $data['start_time'] );

		$data['amount']      = $bookingType->price;
		$data['paid_amount'] = $bookingType->price == 0
			? 0
			: ( $bookingType->deposit_type === 'fixed'
				? $bookingType->deposit_amount
				: $bookingType->deposit_amount * $bookingType->price / 100 );

		Booking::query()->where( 'id', $id )->update( $data );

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

			$paymentId = PaymentModel::query()->create(
				array(
					'amount'         => round( $intent['amount'] / 100, 2 ),
					'method'         => 'stripe',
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
	 * Parse a "HH:MM:SS-HH:MM:SS" slot string into a [start, end] DateTimeImmutable pair
	 * in the business timezone.
	 *
	 * @return array{0: DateTimeImmutable, 1: DateTimeImmutable}
	 * @throws InvalidArgumentException
	 */
	private function parseSlot( string $date, string $slotString ): array {
		[$startTime, $endTime] = explode( '-', $slotString, 2 );
		$tz                    = $this->tzService->getBusinessTimezone();
		$start                 = DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', "$date $startTime", $tz );
		$end                   = DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', "$date $endTime", $tz );

		if ( $start === false || $end === false ) {
			throw new InvalidArgumentException( 'Could not parse slot time.' );
		}

		return array( $start, $end );
	}

	/** @throws Exception */
	private function assertSlotAvailable( DateTimeImmutable $start, DateTimeImmutable $end, ?int $excludeId = null ): void {
		if ( Booking::isBooked( $start, $end, $excludeId ) ) {
			throw new Exception( 'This time slot is already booked.', 409 );
		}
	}

	private function invalidateSlotsCache( int $bookingTypeId, string $date ): void {
		$d = new DateTimeImmutable( $date, $this->tzService->getBusinessTimezone() );
		delete_transient( "sb_slots_{$bookingTypeId}_{$d->format('Y')}_{$d->format('n')}" );
	}

	private function calculateDeposit( object $bookingType ): float {
		if ( (float) $bookingType->price === 0.0 ) {
			return 0.0;
		}

		return $bookingType->deposit_type === 'fixed'
			? (float) $bookingType->deposit_amount
			: (float) $bookingType->deposit_amount * (float) $bookingType->price / 100;
	}
}
