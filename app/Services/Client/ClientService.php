<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Client;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingStatus;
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

	/** @param array{search:string, filter:string, sort:string, direction:string} $params */
	public function directory( array $params, string $now ): QueryBuilder {
		return Booking::query()->clientDirectory( $params['search'], $params['filter'], $params['sort'], $params['direction'], $now );
	}

	/** @param array{page:int, per_page:int, search:string, filter:string, sort:string, direction:string} $params */
	public function list( array $params ): array {
		$now  = gmdate( 'Y-m-d H:i:s' );
		$page = $this->directory( $params, $now )->paginate( $params['page'], $params['per_page'] );

		$page['results'] = $this->rows( $page['results'] );
		$page['meta']    = array(
			'clients'   => Booking::query()->clients( $now )->count(),
			'returning' => Booking::query()->clients( $now )->returning()->count(),
			'today'     => $this->today(),
		);

		return $page;
	}

	/**
	 * Client rows from scopeClients() groups, with the contact details of each newest record.
	 *
	 * @param Booking[] $groups
	 */
	public function rows( array $groups ): array {
		$ids    = array_map( static fn ( $group ) => (int) $group->latest_id, $groups );
		$latest = array();

		if ( ! empty( $ids ) ) {
			foreach ( Booking::query()->where_in( 'id', $ids )->get() as $booking ) {
				$latest[ $booking->id ] = $booking;
			}
		}

		$rows = array();
		foreach ( $groups as $group ) {
			$booking = $latest[ (int) $group->latest_id ] ?? null;

			if ( null !== $booking ) {
				$rows[] = $this->row( $group, $booking );
			}
		}

		return $rows;
	}

	/** @throws ModelNotFoundException When the email has no non-expired booking. */
	public function profile( string $email ): array {
		$now   = gmdate( 'Y-m-d H:i:s' );
		$group = Booking::query()->clients( $now )->where_lower( 'email', $email )->first();

		if ( null === $group ) {
			throw new ModelNotFoundException( esc_html__( 'Client not found.', 'solo-booking' ) );
		}

		$bookings = Booking::query()
			->where_lower( 'email', $email )
			->notExpired()
			->with( array( 'payment', 'bookingType' ) )
			->order_by( 'start_utc', 'DESC' )
			->order_by( 'id', 'DESC' )
			->limit( self::HISTORY_LIMIT + 1 )
			->get();

		$truncated = count( $bookings ) > self::HISTORY_LIMIT;
		$bookings  = array_slice( $bookings, 0, self::HISTORY_LIMIT );
		$newest    = Booking::query()->find( (int) $group->latest_id );

		return array(
			'client'    => array_merge(
				$this->row( $group, $newest ?? $bookings[0] ),
				array(
					'first_booking'          => $group->first_booking,
					'rebook_booking_type_id' => $this->rebookTypeId( $bookings, $now ),
				)
			),
			'bookings'  => array_map(
				static fn ( Booking $booking ) => array_merge(
					$booking->toArray(),
					array(
						'service_name' => $booking->bookingType
							? $booking->bookingType->name
							/* translators: %d: service id, shown when the service no longer exists */
							: sprintf( __( 'Service #%d', 'solo-booking' ), $booking->booking_type_id ),
						'upcoming'     => BookingStatus::holdsSlot( $booking->status ) && $booking->start_utc >= $now,
					)
				),
				$bookings
			),
			'truncated' => $truncated,
			'today'     => $this->today(),
		);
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

	private function row( Booking $group, Booking $newest ): array {
		return array(
			'name'           => $newest->name,
			'email'          => $newest->email,
			'phone'          => '' === (string) $newest->phone ? null : $newest->phone,
			'bookings_count' => (int) $group->bookings_count,
			'total_paid'     => (int) $group->total_paid,
			'returning'      => (int) $group->confirmed_count >= 2,
			'last_booking'   => $group->last_booking,
			'next_booking'   => $group->next_booking,
		);
	}

	private function today(): string {
		return Period::preset( 'today', $this->tz )->startDate();
	}
}
