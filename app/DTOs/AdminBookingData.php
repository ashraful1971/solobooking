<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

/**
 * What the owner entered when creating or editing a booking.
 *
 * @since 1.0.0
 */
final class AdminBookingData {

	/**
	 * Booked service.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	public int $bookingTypeId;

	/**
	 * Client's name.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $name;

	/**
	 * Client's phone number.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $phone;

	/**
	 * Client's email address.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $email;

	/**
	 * Notes, or null to leave them as they are.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $description;

	/**
	 * Answers to the service's questions, keyed by question id, or null to leave them as they are.
	 *
	 * @since 1.0.0
	 * @var array<string,string>|null
	 */
	public ?array $answers;

	/**
	 * Business-local date, Y-m-d.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $date;

	/**
	 * Business-local start: H:i, H:i:s or a slot range. Only the start counts.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $startTime;

	/**
	 * One of BookingStatus, or null to use the default or keep the current one.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $status;

	/**
	 * Whether the deposit was already received in cash. Only used when creating.
	 *
	 * @since 1.0.0
	 * @var bool
	 */
	public bool $paid;

	/**
	 * Whether to email the client. Only used when creating.
	 *
	 * @since 1.0.0
	 * @var bool
	 */
	public bool $notifyCustomer;

	/**
	 * Create an instance from validated input.
	 *
	 * @since 1.0.0
	 *
	 * @param array<string,mixed> $data Fields of StoreBookingRequest.
	 * @return self
	 */
	public static function fromArray( array $data ): self {
		$dto = new self();

		$dto->bookingTypeId  = (int) $data['booking_type_id'];
		$dto->name           = (string) $data['name'];
		$dto->phone          = (string) $data['phone'];
		$dto->email          = $data['email'];
		$dto->description    = isset( $data['description'] ) ? (string) $data['description'] : null;
		$dto->date           = $data['date'];
		$dto->startTime      = $data['start_time'];
		$dto->status         = ( $data['status'] ?? '' ) ?: null;
		$dto->paid           = ( $data['payment_status'] ?? '' ) === 'paid';
		$dto->notifyCustomer = filter_var( $data['notify_customer'] ?? false, FILTER_VALIDATE_BOOLEAN );
		$dto->answers        = isset( $data['answers'] ) ? (array) $data['answers'] : null;

		return $dto;
	}

	/**
	 * Get the booking columns this data sets, leaving out what was not sent.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,int|string>
	 */
	public function columns(): array {
		return array_filter(
			[
				'booking_type_id' => $this->bookingTypeId,
				'name'            => $this->name,
				'phone'           => $this->phone,
				'email'           => $this->email,
				'description'     => $this->description,
				'status'          => $this->status,
			],
			static fn ( $value ) => $value !== null
		);
	}
}
