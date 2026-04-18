<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

use DateTimeImmutable;
use Exception;
use Stripe\Webhook;
use Techimium\SoloBooking\App\Exceptions\ValidationException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\Payment as PaymentModel;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\Enums\PaymentMethod;

class BookingService {

	/**
	 * Create a booking from the admin panel.
	 * Status may be supplied by the caller; defaults to pending.
	 *
	 * @return array Created booking data
	 */
	public function createFromAdmin( array $data ): array {
		$bookingType   = BookingType::query()->find( (int) $data['booking_type_id'] );
		[$start, $end] = $this->parseSlot( $data['date'], $data['start_time'] );

		$this->assertSlotAvailable( $start, $bookingType->duration );

		$data['status']      = $data['status'] ?? BookingStatus::PENDING->value;
		$data['amount']      = $bookingType->price;
		$data['paid_amount'] = $this->calculateDeposit( $bookingType );
		$data['start_time']  = $start->format( 'H:i' );
		$data['end_time']    = $end->format( 'H:i' );

		Booking::query()->create( $data );

		do_action( 'solo_booking/booking_created', $data );
		$this->invalidateSlotsCache( $bookingType->id, $data['date'] );

		return $data;
	}

	/**
	 * Create a booking from the public booking form.
	 * If payment is required and the method is not cash, returns the Stripe client secret.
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
		$this->assertSlotAvailable( $start, $bookingType->duration );

		$data['status']      = $payable > 0 ? BookingStatus::PENDING->value : BookingStatus::APPROVED->value;
		$data['amount']      = $bookingType->price;
		$data['paid_amount'] = $payable;
		$data['start_time']  = $start->format( 'H:i' );
		$data['end_time']    = $end->format( 'H:i' );

		unset( $data['payment_method'] );

		$bookingId = Booking::query()->create( $data );

		do_action( 'solo_booking/booking_created', $data );
		$this->invalidateSlotsCache( $bookingType->id, $data['date'] );

		$clientSecret = null;
		if ( $payable > 0 && $paymentMethod !== PaymentMethod::CASH->value ) {
			$clientSecret = ( new Payment( $paymentMethod ) )->create( $payable, (string) $bookingId );
		}

		return array(
			'booking_id'    => $bookingId,
			'client_secret' => $clientSecret,
		);
	}

	/**
	 * Handle an incoming Stripe webhook.
	 * Verifies the signature, then records the payment and approves the booking.
	 *
	 * @throws \UnexpectedValueException|\Stripe\Exception\SignatureVerificationException
	 */
	public function handleWebhook( string $payload, string $signature ): void {
		$secret = Option::get( 'stripe_webhook_secret' );
		$event  = Webhook::constructEvent( $payload, $signature, $secret );

		if ( $event->type === 'payment_intent.succeeded' ) {
			$intent  = $event->data->object;
			$booking = Booking::query()->find( $intent['metadata']['order_id'] );

			if ( $booking && $booking->status !== BookingStatus::APPROVED->value ) {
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
						'status'     => BookingStatus::APPROVED->value,
					)
				);

				do_action( 'solo_booking/payment_completed', $booking, $paymentId );
			}
		}
	}

	// ── Private helpers ───────────────────────────────────────────────────────

	/**
	 * Parse a "HH:MM:SS-HH:MM:SS" slot string into a [start, end] DateTimeImmutable pair.
	 *
	 * @return array{0: DateTimeImmutable, 1: DateTimeImmutable}
	 */
	private function parseSlot( string $date, string $slotString ): array {
		[$startTime, $endTime] = explode( '-', $slotString );

		return array(
			DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', "$date $startTime" ),
			DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', "$date $endTime" ),
		);
	}

	/** @throws Exception */
	private function assertSlotAvailable( DateTimeImmutable $start, int $duration ): void {
		$end = $start->modify( "+{$duration} minute" );

		if ( Booking::isBooked( $start, $end ) ) {
			throw new Exception( 'This time slot is already booked.', 409 );
		}
	}

	private function invalidateSlotsCache( int $bookingTypeId, string $date ): void {
		$d = new DateTimeImmutable( $date );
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
