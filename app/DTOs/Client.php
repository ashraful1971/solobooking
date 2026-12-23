<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;

/**
 * A client: the bookings that share an email, with the contact details of the newest one.
 *
 * @since 1.0.0
 */
final class Client {

	/**
	 * Name on the newest booking.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $name;

	/**
	 * Email on the newest booking.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $email;

	/**
	 * Phone on the newest booking, null when it has none.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $phone;

	/**
	 * Bookings, expired ones left out.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	public int $bookingsCount;

	/**
	 * Money paid, in minor units.
	 *
	 * @since 1.0.0
	 * @var int
	 */
	public int $totalPaid;

	/**
	 * Whether at least two bookings were confirmed.
	 *
	 * @since 1.0.0
	 * @var bool
	 */
	public bool $isReturning;

	/**
	 * Local start of the first booking.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $firstBooking;

	/**
	 * Local start of the last booking before now.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $lastBooking;

	/**
	 * Local start of the next booking.
	 *
	 * @since 1.0.0
	 * @var string|null
	 */
	public ?string $nextBooking;

	/**
	 * Service that "Book again" offers; set on the profile only.
	 *
	 * @since 1.0.0
	 * @var int|null
	 */
	public ?int $rebookTypeId;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking  $group        A row of Booking::scopeClients().
	 * @param Booking  $newest       The client's newest booking.
	 * @param int|null $rebookTypeId Service that "Book again" offers.
	 */
	public function __construct( Booking $group, Booking $newest, ?int $rebookTypeId = null ) {
		$this->name          = (string) $newest->name;
		$this->email         = (string) $newest->email;
		$this->phone         = '' === (string) $newest->phone ? null : $newest->phone;
		$this->bookingsCount = (int) $group->bookings_count;
		$this->totalPaid     = (int) $group->total_paid;
		$this->isReturning   = (int) $group->confirmed_count >= 2;
		$this->firstBooking  = $group->first_booking;
		$this->lastBooking   = $group->last_booking;
		$this->nextBooking   = $group->next_booking;
		$this->rebookTypeId  = $rebookTypeId;
	}
}
