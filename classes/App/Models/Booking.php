<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\Core\QueryBuilder;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\Support\BookingFilters;
use Techimium\SoloBooking\Support\Period;

/**
 * @method static QueryBuilder holdingSlot()
 * @method static QueryBuilder status( string $status )
 * @method static QueryBuilder matching( string $term )
 * @method static QueryBuilder clients( ?string $now = null )
 * @method static QueryBuilder startingIn( Period $period )
 * @method static QueryBuilder startingFrom( string $utc )
 * @method static QueryBuilder createdIn( Period $period )
 * @method static QueryBuilder notExpired()
 * @method static QueryBuilder needsAttention( string $nowUtc )
 * @method static QueryBuilder inView( string $view, string $nowUtc )
 * @method static QueryBuilder ofType( ?int $bookingTypeId )
 * @method static QueryBuilder filtered( BookingFilters $filters )
 */
class Booking extends Model {

	protected static $table_name = 'sb_bookings';

	protected static $timestamps = true;

	protected static $fillable = array(
		'booking_type_id',
		'payment_id',
		'name',
		'phone',
		'email',
		'description',
		'amount',
		'paid_amount',
		'start_local',
		'end_local',
		'start_utc',
		'end_utc',
		'business_tz',
		'customer_tz',
		'status',
		'manage_seed',
		'reminder_sent_at',
	);

	protected static $hidden = array( 'manage_seed' );

	protected static $sortable = array(
		'date'    => 'start_utc',
		'client'  => 'name',
		'status'  => 'status',
		'amount'  => 'amount',
		'created' => 'created_at',
	);

	protected static $casts = array(
		'id'              => 'int',
		'booking_type_id' => 'int',
		'payment_id'      => 'int',
		'amount'          => 'int',
		'paid_amount'     => 'int',
	);

	public static function notFoundMessage(): string {
		return __( 'Booking not found.', 'solo-booking' );
	}

	/** Bookings that currently hold their time slot. */
	public static function scopeHoldingSlot( QueryBuilder $query ): QueryBuilder {
		return $query->where_in( 'status', BookingStatus::HOLDING_SLOT );
	}

	/** Bookings starting inside a business-local period. */
	public static function scopeStartingIn( QueryBuilder $query, Period $period ): QueryBuilder {
		return $query->where_range( 'start_utc', ...$period->bounds() );
	}

	/** Bookings starting at or after a UTC instant. */
	public static function scopeStartingFrom( QueryBuilder $query, string $utc ): QueryBuilder {
		return $query->where( 'start_utc', '>=', $utc );
	}

	/** Bookings created inside a business-local period. */
	public static function scopeCreatedIn( QueryBuilder $query, Period $period ): QueryBuilder {
		return $query->where_range( 'created_at', ...$period->bounds() );
	}

	/** Everything except abandoned card checkouts. */
	public static function scopeNotExpired( QueryBuilder $query ): QueryBuilder {
		return $query->where( 'status', '!=', BookingStatus::EXPIRED );
	}

	/**
	 * What the owner may need to act on: card checkouts still in flight, and finished
	 * appointments whose cash has not been collected.
	 */
	public static function scopeNeedsAttention( QueryBuilder $query, string $nowUtc ): QueryBuilder {
		return $query->where_group(
			static function ( QueryBuilder $group ) use ( $nowUtc ) {
				$group->where( 'status', BookingStatus::PENDING )->or_where_group(
					static function ( QueryBuilder $cash ) use ( $nowUtc ) {
						$cash->where( 'status', BookingStatus::APPROVED )
							->where( 'end_utc', '<', $nowUtc )
							->where_has(
								'payment',
								static fn ( QueryBuilder $payment ) => $payment->cashPending()
							);
					}
				);
			}
		);
	}

	/** One status tab of the admin list; '' or 'all' keeps every status. */
	public static function scopeStatus( QueryBuilder $query, string $status ): QueryBuilder {
		return $query->when( '' !== $status && 'all' !== $status, static fn ( $q ) => $q->where( 'status', $status ) );
	}

	/** Bookings whose customer name, email, phone or booking type's name contains $term; a blank term keeps all. */
	public static function scopeMatching( QueryBuilder $query, string $term ): QueryBuilder {
		$term = trim( $term );

		if ( '' === $term ) {
			return $query;
		}

		$like    = QueryBuilder::like( $term );
		$typeIds = array_map( 'intval', BookingType::query()->where( 'name', 'LIKE', $like )->pluck( 'id' ) );

		return $query->where_group(
			static function ( QueryBuilder $group ) use ( $like, $typeIds ) {
				$group->or_where( 'name', 'LIKE', $like )
					->or_where( 'email', 'LIKE', $like )
					->or_where( 'phone', 'LIKE', $like )
					->or_where( 'booking_type_id', 'IN', $typeIds );
			}
		);
	}

	/**
	 * One agenda view relative to $nowUtc, with its order: upcoming (holding a slot, not yet
	 * ended) and pending ascending; past (ended) newest first; all = not-yet-ended first in
	 * start order, then ended newest first.
	 */
	public static function scopeInView( QueryBuilder $query, string $view, string $nowUtc ): QueryBuilder {
		switch ( $view ) {
			case 'upcoming':
				return $query->holdingSlot()->where( 'end_utc', '>', $nowUtc )
					->order_by( 'start_utc', 'ASC' )->order_by( 'id', 'ASC' );
			case 'pending':
				return $query->where( 'status', BookingStatus::PENDING )
					->order_by( 'start_utc', 'ASC' )->order_by( 'id', 'ASC' );
			case 'past':
				return $query->where( 'end_utc', '<=', $nowUtc )
					->order_by( 'start_utc', 'DESC' )->order_by( 'id', 'DESC' );
			default:
				return $query->order_by_raw( 'end_utc > %s DESC', array( $nowUtc ) )
					->order_by_raw( 'CASE WHEN end_utc > %s THEN start_utc END ASC', array( $nowUtc ) )
					->order_by( 'start_utc', 'DESC' )->order_by( 'id', 'DESC' );
		}
	}

	/** Bookings of one service; null keeps every service. */
	public static function scopeOfType( QueryBuilder $query, ?int $bookingTypeId ): QueryBuilder {
		return $query->when( null !== $bookingTypeId, static fn ( $q ) => $q->where( 'booking_type_id', $bookingTypeId ) );
	}

	/** The admin agenda's filters and view order; the list, its export and locate all use it. */
	public static function scopeFiltered( QueryBuilder $query, BookingFilters $filters ): QueryBuilder {
		return $query->inView( $filters->view, $filters->nowUtc )
			->status( (string) $filters->status )
			->matching( $filters->search )
			->ofType( $filters->bookingTypeId )
			->when( null !== $filters->date, static fn ( $q ) => $q->startingIn( $filters->date ) );
	}

	/**
	 * Header and tab counts over the whole calendar, ignoring any filter.
	 *
	 * @return array{upcoming:int, today:int, pending:int, all:int}
	 */
	public static function agendaSummary( string $nowUtc, Period $today ): array {
		$holding         = BookingStatus::HOLDING_SLOT;
		$in              = implode( ',', array_fill( 0, count( $holding ), '%s' ) );
		[ $start, $end ] = $today->bounds();

		$row = static::query()
			->select_raw( 'COUNT(*) AS all_count' )
			->select_raw( "SUM(status IN ({$in}) AND end_utc > %s) AS upcoming_count", array_merge( $holding, array( $nowUtc ) ) )
			->select_raw( "SUM(status IN ({$in}) AND start_utc >= %s AND start_utc < %s) AS today_count", array_merge( $holding, array( $start, $end ) ) )
			->select_raw( 'SUM(status = %s) AS pending_count', array( BookingStatus::PENDING ) )
			->first();

		return array(
			'upcoming' => (int) ( $row->upcoming_count ?? 0 ),
			'today'    => (int) ( $row->today_count ?? 0 ),
			'pending'  => (int) ( $row->pending_count ?? 0 ),
			'all'      => (int) ( $row->all_count ?? 0 ),
		);
	}

	/**
	 * The page of the filtered list that holds booking $id, or null when the view is `all`
	 * or the booking is not in the match.
	 */
	public static function pageOf( int $id, BookingFilters $filters, int $perPage ): ?int {
		if ( ! in_array( $filters->view, array( 'upcoming', 'pending', 'past' ), true ) ) {
			return null;
		}

		$booking = static::query()->filtered( $filters )->where( 'id', $id )->first();

		if ( null === $booking ) {
			return null;
		}

		$before = 'past' === $filters->view ? '>' : '<';
		$start  = $booking->start_utc;
		$count  = static::query()
			->filtered( $filters )
			->where_group(
				static function ( QueryBuilder $group ) use ( $before, $start, $id ) {
					$group->where( 'start_utc', $before, $start )->or_where_group(
						static fn ( QueryBuilder $same ) => $same->where( 'start_utc', $start )->where( 'id', $before, $id )
					);
				}
			)
			->count();

		return intdiv( $count, $perPage ) + 1;
	}

	/**
	 * Non-expired bookings grouped by case-insensitive email: `bookings_count`, `total_paid`,
	 * `confirmed_count`, `last_booking` / `next_booking` (slot-holding bookings only), the newest
	 * booking's id as `latest_id` and `activity_utc`. Filter with having(), page with paginate().
	 */
	public static function scopeClients( QueryBuilder $query, ?string $now = null ): QueryBuilder {
		$now     = $now ?? gmdate( 'Y-m-d H:i:s' );
		$holding = BookingStatus::HOLDING_SLOT;
		$in      = implode( ',', array_fill( 0, count( $holding ), '%s' ) );

		return $query
			->where( 'status', '!=', BookingStatus::EXPIRED )
			->select_raw( 'LOWER(email) AS client_key, MAX(id) AS latest_id, COUNT(*) AS bookings_count' )
			->select_raw( 'SUM(paid_amount) AS total_paid, MAX(start_utc) AS activity_utc' )
			->select_raw(
				"MAX(CASE WHEN start_utc < %s AND status IN ({$in}) THEN start_local END) AS last_booking",
				array_merge( array( $now ), $holding )
			)
			->select_raw(
				"MIN(CASE WHEN start_utc >= %s AND status IN ({$in}) THEN start_local END) AS next_booking",
				array_merge( array( $now ), $holding )
			)
			->select_raw( 'SUM(status = %s) AS confirmed_count', array( BookingStatus::APPROVED ) )
			->group_by( 'client_key' );
	}

	/**
	 * IDs of bookings whose customer name, email, phone or booking type's name contains $term.
	 *
	 * @return int[]
	 */
	public static function search( string $term ): array {
		return array_map( 'intval', static::query()->matching( $term )->pluck( 'id' ) );
	}

	/**
	 * One page of clients: bookings grouped by case-insensitive email, most recent
	 * booking first. Name and phone come from the client's latest booking; a client is
	 * listed when any of their bookings matches $search.
	 *
	 * @return array{results: array[], total: int}
	 */
	public static function clientAggregates( string $search, int $page, int $perPage ): array {
		$like  = QueryBuilder::like( $search );
		$query = static::query()
			->clients()
			->when(
				'' !== $search,
				static fn ( $q ) => $q
					->select_raw(
						'SUM(name LIKE %s OR email LIKE %s OR phone LIKE %s) AS matches',
						array( $like, $like, $like )
					)
					->having( 'matches', '>', 0 )
			)
			->order_by( 'activity_utc', 'DESC' )
			->order_by( 'latest_id', 'DESC' );

		$groups    = $query->paginate( $page, $perPage );
		$latest    = array();
		$latestIds = array_map( static fn ( $group ) => (int) $group->latest_id, $groups['results'] );
		foreach ( static::query()->where_in( 'id', $latestIds )->get() as $booking ) {
			$latest[ $booking->id ] = $booking;
		}

		$results = array();
		foreach ( $groups['results'] as $group ) {
			$booking = $latest[ (int) $group->latest_id ] ?? null;

			if ( null === $booking ) {
				continue;
			}

			$results[] = array(
				'name'           => $booking->name,
				'phone'          => $booking->phone,
				'email'          => $booking->email,
				'bookings_count' => (int) $group->bookings_count,
				'total_paid'     => (int) $group->total_paid,
				'last_booking'   => $group->last_booking,
				'next_booking'   => $group->next_booking,
			);
		}

		return array(
			'results' => $results,
			'total'   => $groups['total'],
		);
	}

	/** @return static[] Every booking of a client (email matched case-insensitively), newest first. */
	public static function forClient( string $email ): array {
		return static::query()
			->where( 'email', $email )
			->where( 'status', '!=', BookingStatus::EXPIRED )
			->order_by( 'start_utc', 'DESC' )
			->get();
	}

	/**
	 * One page of bookings for an exact customer email, with their booking type
	 * loaded. The privacy exporter pages with $page; the eraser always asks for
	 * page 1, because each erased row stops matching and the next page is again
	 * at offset 0.
	 *
	 * @return static[]
	 */
	public static function findByEmail( string $email, int $page, int $perPage = 20 ): array {
		return static::query()
			->with( 'bookingType' )
			->where( 'email', $email )
			->order_by( 'id', 'ASC' )
			->limit( $perPage )
			->offset( ( max( 1, $page ) - 1 ) * $perPage )
			->get();
	}

	/**
	 * Booked time ranges of a calendar month, grouped by local date:
	 * ['Y-m-d' => [['H:i:s', 'H:i:s', buffer_minutes], ...]], where buffer_minutes is
	 * the booking type's own buffer (0 when it has none). $excludeId leaves one booking out
	 * (the one being edited).
	 */
	public static function getBookedSlotsForMonth( int $month, int $year, ?int $excludeId = null ): array {
		$firstDay = sprintf( '%04d-%02d-01 00:00:00', $year, $month );
		$lastDay  = sprintf( '%04d-%02d-%02d 23:59:59', $year, $month, (int) ( new DateTimeImmutable( $firstDay ) )->format( 't' ) );

		$byDate = array();
		$bookings = static::holdingSlot()
			->with( 'bookingType' )
			->where_between( 'start_local', $firstDay, $lastDay )
			->when( null !== $excludeId, static fn ( $q ) => $q->where( 'id', '!=', $excludeId ) )
			->get();

		foreach ( $bookings as $booking ) {
			$byDate[ substr( $booking->start_local, 0, 10 ) ][] = array(
				substr( $booking->start_local, 11 ),
				substr( $booking->end_local, 11 ),
				$booking->ownBufferMinutes(),
			);
		}

		return $byDate;
	}

	/**
	 * Check whether a time window collides with any approved/pending booking.
	 *
	 * Every booking holds its type's buffer (or $defaultBuffer when the type has none)
	 * after its end, and the proposed window holds $bufferMinutes after its own end, so
	 * two bookings collide when [start, end + buffer) ranges overlap.
	 *
	 * @param DateTimeImmutable $start         Start of the proposed slot (any timezone; converted to UTC internally).
	 * @param DateTimeImmutable $end           End of the proposed slot.
	 * @param int|null          $excludeId     Booking ID to exclude (used when updating an existing booking).
	 * @param int               $bufferMinutes Buffer the proposed booking keeps after its end.
	 * @param int               $defaultBuffer Buffer for existing bookings whose type has none.
	 */
	public static function isBooked( DateTimeImmutable $start, DateTimeImmutable $end, ?int $excludeId = null, int $bufferMinutes = 0, int $defaultBuffer = 0 ): bool {
		$utc           = new DateTimeZone( 'UTC' );
		$startUtc      = $start->setTimezone( $utc );
		$endUtc        = $end->setTimezone( $utc )->modify( '+' . max( 0, $bufferMinutes ) . ' minutes' );
		$defaultBuffer = max( 0, $defaultBuffer );
		$widestBuffer  = max( $defaultBuffer, (int) BookingType::query()->max( 'buffer_time' ) );

		// A booking can only reach the proposed start through its buffer if it ended
		// no more than the widest buffer in use before it; the exact check follows in PHP.
		$candidates = static::holdingSlot()
			->with( 'bookingType' )
			->where( 'start_utc', '<', $endUtc->format( 'Y-m-d H:i:s' ) )
			->where( 'end_utc', '>', $startUtc->modify( "-{$widestBuffer} minutes" )->format( 'Y-m-d H:i:s' ) );

		if ( null !== $excludeId ) {
			$candidates->where( 'id', '!=', $excludeId );
		}

		foreach ( $candidates->get() as $booking ) {
			$buffer    = $booking->ownBufferMinutes() > 0 ? $booking->ownBufferMinutes() : $defaultBuffer;
			$heldUntil = ( new DateTimeImmutable( $booking->end_utc, $utc ) )->modify( "+{$buffer} minutes" );

			if ( $heldUntil > $startUtc ) {
				return true;
			}
		}

		return false;
	}

	/** The booking type's own buffer after a booking; 0 when it has none (or the type is gone). */
	public function ownBufferMinutes(): int {
		$type = $this->bookingType;

		return $type ? $type->buffer_time : 0;
	}

	protected function bookingType(): Relation {
		return $this->belongsTo( BookingType::class, 'booking_type_id' );
	}

	protected function payment(): Relation {
		return $this->belongsTo( Payment::class, 'payment_id' );
	}
}
