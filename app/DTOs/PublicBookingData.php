<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

/**
 * What a visitor sent with the booking form.
 *
 * @since 1.0.0
 */
final class PublicBookingData {

	/**
	 * Booked service.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	public int $bookingTypeId;

	/**
	 * Visitor's name.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $name;

	/**
	 * Visitor's phone number.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $phone;

	/**
	 * Visitor's email address.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $email;

	/**
	 * Visitor's message to the owner; empty when none.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $description;

	/**
	 * Business-local date, Y-m-d.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $date;

	/**
	 * The chosen slot, H:i:s-H:i:s. Only the start counts.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $startTime;

	/**
	 * One of PaymentMethod, or null when the visitor was not asked.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $paymentMethod;

	/**
	 * Visitor's IANA timezone, when the browser knows it.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $customerTimezone;

	/**
	 * Answers to the service's questions, keyed by question id.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	public array $answers;

	/**
	 * Create an instance from validated input.
	 *
	 * @since 1.0.0
	 *
	 * @param array<string,mixed> $data Fields of PublicBookingRequest.
	 * @return self
	 */
	public static function fromArray( array $data ): self {
		$dto = new self();

		$dto->bookingTypeId    = (int) $data['booking_type_id'];
		$dto->name             = (string) $data['name'];
		$dto->phone            = (string) $data['phone'];
		$dto->email            = $data['email'];
		$dto->description      = (string) ( $data['description'] ?? '' );
		$dto->date             = $data['date'];
		$dto->startTime        = $data['start_time'];
		$dto->paymentMethod    = ( $data['payment_method'] ?? '' ) ?: null;
		$dto->customerTimezone = ( $data['customer_tz'] ?? '' ) ?: null;
		$dto->answers          = (array) ( $data['answers'] ?? [] );

		return $dto;
	}

	/**
	 * Get the booking columns this data sets.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,int|string|null>
	 */
	public function columns(): array {
		return [
			'booking_type_id' => $this->bookingTypeId,
			'name'            => $this->name,
			'phone'           => $this->phone,
			'email'           => $this->email,
			'description'     => $this->description,
			'customer_tz'     => $this->customerTimezone,
		];
	}
}
