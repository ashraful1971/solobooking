<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\DTOs;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;

/** A client: the bookings that share an email, with the contact details of the newest one. */
final class Client {

	/** Name on the newest booking. */
	public string $name;

	/** Email on the newest booking. */
	public string $email;

	/** Phone on the newest booking, null when it has none. */
	public ?string $phone;

	/** Bookings, expired ones left out. */
	public int $bookingsCount;

	/** Money paid, in minor units. */
	public int $totalPaid;

	/** Whether at least two bookings were confirmed. */
	public bool $isReturning;

	/** Local start of the first booking. */
	public ?string $firstBooking;

	/** Local start of the last booking before now. */
	public ?string $lastBooking;

	/** Local start of the next booking. */
	public ?string $nextBooking;

	/** Service that "Book again" offers; set on the profile only. */
	public ?int $rebookTypeId;

	/** Constructor. */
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
