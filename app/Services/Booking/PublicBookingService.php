<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingSource;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\HookName;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentPurpose;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Contracts\PaymentGateway;
use Techimium\SoloBooking\App\DTOs\BookingConfirmation;
use Techimium\SoloBooking\App\DTOs\PublicBookingData;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Payment\PaymentSettings;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Questions;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Throwable;

/**
 * Creates bookings from the visitor's booking form.
 *
 * A card booking stays pending and holds its time until Stripe confirms the payment or the
 * hold expires. Any other booking is confirmed at once.
 *
 * @since 1.0.0
 */
class PublicBookingService {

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
	 * Knows which payment methods are accepted.
	 *
	 * @since 1.0.0
	 * @var PaymentSettings
	 */
	private PaymentSettings $paymentSettings;

	/**
	 * Creates the visitor's manage-booking token.
	 *
	 * @since 1.0.0
	 * @var ManageLinks
	 */
	private ManageLinks $manageLinks;

	/**
	 * Takes card payments.
	 *
	 * @since 1.0.0
	 * @var PaymentGateway
	 */
	private PaymentGateway $gateway;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param SlotService     $slots           Knows which times are offered.
	 * @param SlotGuard       $guard           Prevents double bookings.
	 * @param PaymentSettings $paymentSettings Knows which payment methods are accepted.
	 * @param ManageLinks     $manageLinks     Creates the visitor's manage-booking token.
	 * @param PaymentGateway  $gateway         Takes card payments.
	 */
	public function __construct( SlotService $slots, SlotGuard $guard, PaymentSettings $paymentSettings, ManageLinks $manageLinks, PaymentGateway $gateway ) {
		$this->slots           = $slots;
		$this->guard           = $guard;
		$this->paymentSettings = $paymentSettings;
		$this->manageLinks     = $manageLinks;
		$this->gateway         = $gateway;
	}

	/**
	 * Book a time.
	 *
	 * @since 1.0.0
	 *
	 * @param PublicBookingData $data What the visitor sent.
	 * @return BookingConfirmation
	 * @throws ValidationException When the service, time or payment method is not offered.
	 */
	public function book( PublicBookingData $data ): BookingConfirmation {
		$bookingType = BookingType::findOrInvalid( $data->bookingTypeId );
		$deposit     = $bookingType->deposit();

		if ( $deposit > 0 ) {
			$this->assertPaymentMethodOffered( $data->paymentMethod, $deposit );
		}

		$slot = $this->slots->resolve( $bookingType, $data->date, $data->startTime );
		$this->slots->assertBookable( $bookingType, $slot );

		$awaitsCard = $deposit > 0 && $data->paymentMethod === PaymentMethod::STRIPE;
		$columns    = array_merge(
			$data->columns(),
			$slot->columns(),
			[
				'status'       => $awaitsCard ? BookingStatus::PENDING : BookingStatus::APPROVED,
				'service_name' => $bookingType->name,
				'amount'       => $bookingType->price,
				'currency'     => BusinessProfile::currency(),
				'source'       => BookingSource::FORM,
				'answers'      => Questions::answer( $bookingType->questions ?? [], $data->answers ),
			]
		);

		$booking = $this->guard->claim(
			$slot,
			$this->slots->bufferMinutes( $bookingType ),
			static function () use ( $columns, $deposit, $data ) {
				$booking = Booking::create( $columns );

				if ( $deposit > 0 ) {
					// What is owed; it becomes COMPLETED once the money is received.
					Payment::create(
						[
							'booking_id' => $booking->id,
							'purpose'    => PaymentPurpose::whenBooking( $deposit, $booking->amount ),
							'amount'     => $deposit,
							'currency'   => $booking->currency,
							'method'     => $data->paymentMethod,
							'status'     => PaymentStatus::PENDING,
						]
					);
				}

				return $booking;
			}
		);

		do_action( HookName::BOOKING_CREATED, $booking, $awaitsCard );
		$this->slots->flushCache();

		$clientSecret = $awaitsCard ? $this->startCardPayment( $booking ) : null;

		// Re-read, so a token seed already written by the confirmation email is reused.
		$booking = Booking::findOrFail( $booking->id );

		return new BookingConfirmation( $booking, $clientSecret, $this->manageLinks->token( $booking ) );
	}

	/**
	 * Create the Stripe payment for a held booking.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking     $booking     The pending booking.
	 * @return string Client secret the form confirms the card with.
	 * @throws Throwable When Stripe refuses; the held time is released first.
	 */
	private function startCardPayment( Booking $booking ): string {
		$payment = $booking->payment;

		try {
			$card = $this->gateway->create(
				$payment->amount,
				$payment->currency,
				(string) $booking->id,
				/* translators: 1: service name, 2: business name, 3: booking number */
				sprintf( __( '%1$s, %2$s (booking %3$d)', 'solo-booking' ), $booking->service_name, BusinessProfile::name(), $booking->id ),
				$booking->email
			);
			$payment->update( [ 'transaction_id' => $card->id ] );

			return $card->clientSecret;
		} catch ( Throwable $exception ) {
			// Release the time now instead of leaving it to the expiry cron job.
			$booking->update( [ 'status' => BookingStatus::EXPIRED ] );
			$payment->update( [ 'status' => PaymentStatus::REJECTED ] );
			$this->slots->flushCache();

			throw $exception;
		}
	}

	/**
	 * Check that the deposit can be paid the way the visitor chose.
	 *
	 * @since 1.0.0
	 *
	 * @param string|null $method  One of PaymentMethod.
	 * @param int         $deposit Deposit in minor units.
	 * @return void
	 * @throws ValidationException When it cannot.
	 */
	private function assertPaymentMethodOffered( ?string $method, int $deposit ): void {
		if ( $method === null ) {
			throw new ValidationException( esc_html__( 'Payment method is required.', 'solo-booking' ) );
		}

		if ( $method === PaymentMethod::CASH && ! $this->paymentSettings->acceptsCash() ) {
			throw new ValidationException( esc_html__( 'Cash payments are not accepted.', 'solo-booking' ) );
		}

		if ( $method === PaymentMethod::STRIPE && ! $this->paymentSettings->acceptsCard() ) {
			throw new ValidationException( esc_html__( 'Card payments are not available.', 'solo-booking' ) );
		}

		if ( $method === PaymentMethod::STRIPE && $deposit < PaymentSettings::MIN_CARD_CHARGE ) {
			throw new ValidationException( esc_html__( 'Card payment is not available for this amount. Please choose to pay at the appointment.', 'solo-booking' ) );
		}
	}
}
