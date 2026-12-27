<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

/**
 * A card payment as the gateway reports it.
 *
 * @since 1.0.0
 */
final class CardPayment {

	/**
	 * The gateway's id.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $id;

	/**
	 * Id of the booking it was created for, 0 when it names none.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	public int $bookingId;

	/**
	 * Amount in minor units.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	public int $amount;

	/**
	 * ISO currency code, in upper case.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $currency;

	/**
	 * Whether the money was taken.
	 *
	 * @since 1.0.0
	 * @var bool
	 */
	public bool $paid;

	/**
	 * Whether it was cancelled and can no longer be paid.
	 *
	 * @since 1.0.0
	 * @var bool
	 */
	public bool $cancelled;

	/**
	 * Secret the browser finishes the payment with.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $clientSecret;

	/**
	 * What the gateway sent, without the secret; kept with the payment for reference.
	 *
	 * @since 1.0.0
	 * @var array
	 */
	public array $details;

	/**
	 * Read a Stripe PaymentIntent.
	 *
	 * @since 1.0.0
	 *
	 * @param array $intent Decoded PaymentIntent.
	 * @return self
	 */
	public static function fromStripe( array $intent ): self {
		$status = (string) ( $intent['status'] ?? '' );
		$dto    = new self();

		$dto->id           = (string) ( $intent['id'] ?? '' );
		$dto->bookingId    = (int) ( $intent['metadata']['sb_booking_id'] ?? 0 );
		$dto->amount       = (int) ( $intent['amount'] ?? 0 );
		$dto->currency     = strtoupper( (string) ( $intent['currency'] ?? '' ) );
		$dto->paid         = $status === 'succeeded';
		$dto->cancelled    = $status === 'canceled';
		$dto->clientSecret = (string) ( $intent['client_secret'] ?? '' );
		$dto->details      = array_intersect_key( $intent, [ 'livemode' => true ] );

		return $dto;
	}
}
