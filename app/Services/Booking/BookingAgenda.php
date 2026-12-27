<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\DTOs\BookingFilters;
use Techimium\SoloBooking\App\DTOs\Pagination;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;

/**
 * Reads bookings for the owner's Bookings screen.
 *
 * @since 1.0.0
 */
class BookingAgenda {

	/**
	 * Knows the business timezone.
	 *
	 * @since 1.0.0
	 * @var TimezoneService
	 */
	private TimezoneService $tz;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param TimezoneService $tz Knows the business timezone.
	 */
	public function __construct( TimezoneService $tz ) {
		$this->tz = $tz;
	}

	/**
	 * Get a page of bookings with their service and payment.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingFilters $filters    Which bookings, and in what order.
	 * @param Pagination     $pagination The page.
	 * @param int|null       $locate     Booking to open the page of, when it matches the filters.
	 * @return array<string,mixed> Page envelope.
	 */
	public function page( BookingFilters $filters, Pagination $pagination, ?int $locate = null ): array {
		$located = $locate === null ? null : Booking::pageOf( $locate, $filters, $pagination->perPage );

		return Booking::query()
			->filtered( $filters )
			->with( [ 'payment', 'payments', 'bookingType' ] )
			->paginate( $located ?? $pagination->page, $pagination->perPage );
	}

	/**
	 * Get today's date and the counts over the whole calendar, ignoring any filter.
	 *
	 * @since 1.0.0
	 *
	 * @param string $nowUtc Current time in UTC.
	 * @return array{today: string, summary: array<string,int>}
	 */
	public function overview( string $nowUtc ): array {
		$today = Period::preset( 'today', $this->tz );

		return [
			'today'   => $today->startDate(),
			'summary' => Booking::agendaSummary( $nowUtc, $today ),
		];
	}

	/**
	 * Get a booking with its service and payment.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Booking id.
	 * @return Booking
	 */
	public function find( int $id ): Booking {
		return Booking::query()->with( [ 'payment', 'payments', 'bookingType' ] )->findOrFail( $id );
	}
}
