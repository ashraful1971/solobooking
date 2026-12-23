<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Client;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\DTOs\Client;
use Techimium\SoloBooking\App\DTOs\ClientFilters;
use Techimium\SoloBooking\App\DTOs\Pagination;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Database\QueryBuilder;
use Techimium\SoloBooking\Core\Exceptions\ModelNotFoundException;

/** Clients are not stored: they are the distinct customer emails found in bookings. */
class ClientService {

	public const HISTORY_LIMIT = 500;

	private TimezoneService $tz;

	public function __construct( TimezoneService $tz ) {
		$this->tz = $tz;
	}

	public function directory( ClientFilters $filters, string $now ): QueryBuilder {
		return Booking::query()->clientDirectory( $filters->search, $filters->filter, $filters->sort, $filters->direction, $now );
	}

	public function list( ClientFilters $filters, Pagination $pagination ): array {
		$now  = gmdate( 'Y-m-d H:i:s' );
		$page = $this->directory( $filters, $now )->paginate( $pagination->page, $pagination->perPage );

		$page['results'] = $this->rows( $page['results'] );
		$page['meta']    = [
			'clients'   => Booking::query()->clients( $now )->count(),
			'returning' => Booking::query()->clients( $now )->returning()->count(),
			'today'     => $this->today(),
		];

		return $page;
	}

	/**
	 * Turn scopeClients() groups into clients, with the contact details of each newest record.
	 *
	 * @param Booking[] $groups
	 * @return Client[]
	 */
	public function rows( array $groups ): array {
		$ids    = array_map( static fn ( $group ) => (int) $group->latest_id, $groups );
		$latest = [];

		if ( ! empty( $ids ) ) {
			foreach ( Booking::query()->whereIn( 'id', $ids )->get() as $booking ) {
				$latest[ $booking->id ] = $booking;
			}
		}

		$rows = [];
		foreach ( $groups as $group ) {
			$booking = $latest[ (int) $group->latest_id ] ?? null;

			if ( null !== $booking ) {
				$rows[] = new Client( $group, $booking );
			}
		}

		return $rows;
	}

	/**
	 * Get a client and their history, newest first.
	 *
	 * @return array{client: Client, bookings: Booking[], truncated: bool, today: string}
	 * @throws ModelNotFoundException When the email has no non-expired booking.
	 */
	public function profile( string $email ): array {
		$now   = gmdate( 'Y-m-d H:i:s' );
		$group = Booking::query()->clients( $now )->whereLower( 'email', $email )->first();

		if ( null === $group ) {
			throw new ModelNotFoundException( esc_html__( 'Client not found.', 'solo-booking' ) );
		}

		$bookings = Booking::query()
			->whereLower( 'email', $email )
			->notExpired()
			->with( [ 'payment', 'bookingType' ] )
			->orderBy( 'start_utc', 'DESC' )
			->orderBy( 'id', 'DESC' )
			->limit( self::HISTORY_LIMIT + 1 )
			->get();

		$truncated = count( $bookings ) > self::HISTORY_LIMIT;
		$bookings  = array_slice( $bookings, 0, self::HISTORY_LIMIT );
		$newest    = Booking::query()->find( (int) $group->latest_id );

		return [
			'client'    => new Client( $group, $newest ?? $bookings[0], $this->rebookTypeId( $bookings, $now ) ),
			'bookings'  => $bookings,
			'truncated' => $truncated,
			'today'     => $this->today(),
		];
	}

	/**
	 * The service Book again offers: the latest past slot-holding booking's, else the earliest
	 * upcoming one's, else the newest booking's. $bookings are newest first (the loaded history).
	 *
	 * @param Booking[] $bookings
	 */
	private function rebookTypeId( array $bookings, string $now ): ?int {
		$last   = null;
		$next   = null;
		$latest = null;

		foreach ( $bookings as $booking ) {
			if ( null === $latest || $booking->id > $latest->id ) {
				$latest = $booking;
			}
			if ( ! BookingStatus::holdsSlot( $booking->status ) ) {
				continue;
			}
			if ( $booking->start_utc < $now ) {
				$last = $last ?? $booking;
			} else {
				$next = $booking;
			}
		}

		$pick = $last ?? $next ?? $latest;

		return $pick ? (int) $pick->booking_type_id : null;
	}

	private function today(): string {
		return Period::preset( 'today', $this->tz )->startDate();
	}
}
