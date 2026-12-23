<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\DTOs\BookingFilters;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Database\Model;
use Techimium\SoloBooking\Core\Database\QueryBuilder;
use Techimium\SoloBooking\Core\Database\Relation;

/**
 * @method static QueryBuilder holdingSlot()
 * @method static QueryBuilder status( string $status )
 * @method static QueryBuilder matching( string $term )
 * @method static QueryBuilder clients( ?string $now = null )
 * @method static QueryBuilder returning()
 * @method static QueryBuilder withoutNextBooking()
 * @method static QueryBuilder clientMatching( string $term )
 * @method static QueryBuilder clientDirectory( string $search, string $filter, string $sort, string $direction, ?string $now = null )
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

	protected static $tableName = 'sb_bookings';

	protected static $timestamps = true;

	protected static $fillable = [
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
	];

	protected static $hidden = [ 'manage_seed' ];

	/** Client directory sort keys → aggregate aliases of scopeClients(). */
	public const CLIENT_SORTABLE = [
		'name'  => 'client_name',
		'count' => 'bookings_count',
		'last'  => 'last_booking',
		'next'  => 'next_booking',
		'paid'  => 'total_paid',
	];

	protected static $sortable = [
		'date'    => 'start_utc',
		'client'  => 'name',
		'status'  => 'status',
		'amount'  => 'amount',
		'created' => 'created_at',
	];

	protected static $casts = [
		'id'              => 'int',
		'booking_type_id' => 'int',
		'payment_id'      => 'int',
		'amount'          => 'int',
		'paid_amount'     => 'int',
	];

	public static function notFoundMessage(): string {
		return __( 'Booking not found.', 'solo-booking' );
	}

	/** Bookings that currently hold their time slot. */
	public static function scopeHoldingSlot( QueryBuilder $query ): QueryBuilder {
		return $query->whereIn( 'status', BookingStatus::HOLDING_SLOT );
	}

	/** Bookings starting inside a business-local period. */
	public static function scopeStartingIn( QueryBuilder $query, Period $period ): QueryBuilder {
		return $query->whereRange( 'start_utc', ...$period->bounds() );
	}

	/** Bookings starting at or after a UTC instant. */
	public static function scopeStartingFrom( QueryBuilder $query, string $utc ): QueryBuilder {
		return $query->where( 'start_utc', '>=', $utc );
	}

	/** Bookings created inside a business-local period. */
	public static function scopeCreatedIn( QueryBuilder $query, Period $period ): QueryBuilder {
		return $query->whereRange( 'created_at', ...$period->bounds() );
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
		return $query->whereGroup(
			static function ( QueryBuilder $group ) use ( $nowUtc ) {
				$group->where( 'status', BookingStatus::PENDING )->orWhereGroup(
					static function ( QueryBuilder $cash ) use ( $nowUtc ) {
						$cash->where( 'status', BookingStatus::APPROVED )
							->where( 'end_utc', '<', $nowUtc )
							->whereHas(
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

		return $query->whereGroup(
			static function ( QueryBuilder $group ) use ( $like, $typeIds ) {
				$group->orWhere( 'name', 'LIKE', $like )
					->orWhere( 'email', 'LIKE', $like )
					->orWhere( 'phone', 'LIKE', $like )
					->orWhere( 'booking_type_id', 'IN', $typeIds );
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
					->orderBy( 'start_utc', 'ASC' )->orderBy( 'id', 'ASC' );
			case 'pending':
				return $query->where( 'status', BookingStatus::PENDING )
					->orderBy( 'start_utc', 'ASC' )->orderBy( 'id', 'ASC' );
			case 'past':
				return $query->where( 'end_utc', '<=', $nowUtc )
					->orderBy( 'start_utc', 'DESC' )->orderBy( 'id', 'DESC' );
			default:
				return $query->orderByRaw( 'end_utc > %s DESC', [ $nowUtc ] )
					->orderByRaw( 'CASE WHEN end_utc > %s THEN start_utc END ASC', [ $nowUtc ] )
					->orderBy( 'start_utc', 'DESC' )->orderBy( 'id', 'DESC' );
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
			->selectRaw( 'COUNT(*) AS all_count' )
			->selectRaw( "SUM(status IN ({$in}) AND end_utc > %s) AS upcoming_count", array_merge( $holding, [ $nowUtc ] ) )
			->selectRaw( "SUM(status IN ({$in}) AND start_utc >= %s AND start_utc < %s) AS today_count", array_merge( $holding, [ $start, $end ] ) )
			->selectRaw( 'SUM(status = %s) AS pending_count', [ BookingStatus::PENDING ] )
			->first();

		return [
			'upcoming' => (int) ( $row->upcoming_count ?? 0 ),
			'today'    => (int) ( $row->today_count ?? 0 ),
			'pending'  => (int) ( $row->pending_count ?? 0 ),
			'all'      => (int) ( $row->all_count ?? 0 ),
		];
	}

	/**
	 * The page of the filtered list that holds booking $id, or null when the view is `all`
	 * or the booking is not in the match.
	 */
	public static function pageOf( int $id, BookingFilters $filters, int $perPage ): ?int {
		if ( ! in_array( $filters->view, [ 'upcoming', 'pending', 'past' ], true ) ) {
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
			->whereGroup(
				static function ( QueryBuilder $group ) use ( $before, $start, $id ) {
					$group->where( 'start_utc', $before, $start )->orWhereGroup(
						static fn ( QueryBuilder $same ) => $same->where( 'start_utc', $start )->where( 'id', $before, $id )
					);
				}
			)
			->count();

		return intdiv( $count, $perPage ) + 1;
	}

	/**
	 * Non-expired bookings grouped by case-insensitive email: `bookings_count`, `total_paid`,
	 * `confirmed_count`, `last_booking` / `next_booking` (slot-holding bookings only),
	 * `first_booking`, the newest booking's id as `latest_id` and name as `client_name`, and
	 * `activity_utc`. Filter with having(), page with paginate().
	 */
	public static function scopeClients( QueryBuilder $query, ?string $now = null ): QueryBuilder {
		$now = $now ?? gmdate( 'Y-m-d H:i:s' );

		[ $last, $lastBindings ] = self::slotDate( 'last', $now );
		[ $next, $nextBindings ] = self::slotDate( 'next', $now );

		return $query
			->where( 'status', '!=', BookingStatus::EXPIRED )
			->selectRaw( 'LOWER(email) AS client_key, MAX(id) AS latest_id, COUNT(*) AS bookings_count' )
			->selectRaw( 'SUM(paid_amount) AS total_paid, MAX(start_utc) AS activity_utc, MIN(start_local) AS first_booking' )
			// The newest record's name: ids are zero-padded so MAX() picks the highest id.
			->selectRaw( "SUBSTRING(MAX(CONCAT(LPAD(id, 12, '0'), name)), 13) AS client_name" )
			->selectRaw( "{$last} AS last_booking", $lastBindings )
			->selectRaw( "{$next} AS next_booking", $nextBindings )
			->selectRaw( 'SUM(status = %s) AS confirmed_count', [ BookingStatus::APPROVED ] )
			->groupBy( 'client_key' );
	}

	/**
	 * A client's last (before $now) or next (from $now) slot-holding start, as an aggregate.
	 *
	 * @return array{0: string, 1: array} SQL and its bindings.
	 */
	private static function slotDate( string $which, string $now ): array {
		$holding = BookingStatus::HOLDING_SLOT;
		$in      = implode( ',', array_fill( 0, count( $holding ), '%s' ) );
		$sql     = 'last' === $which
			? "MAX(CASE WHEN start_utc < %s AND status IN ({$in}) THEN start_local END)"
			: "MIN(CASE WHEN start_utc >= %s AND status IN ({$in}) THEN start_local END)";

		return [ $sql, array_merge( [ $now ], $holding ) ];
	}

	/** Clients with at least two confirmed bookings. Use after clients(). */
	public static function scopeReturning( QueryBuilder $query ): QueryBuilder {
		return $query->having( 'confirmed_count', '>=', 2 );
	}

	/** Clients with no upcoming slot-holding booking. Use after clients(). */
	public static function scopeWithoutNextBooking( QueryBuilder $query ): QueryBuilder {
		return $query->having( 'next_booking', null );
	}

	/**
	 * Clients with a booking whose name, email or phone contains $term; a term without letters
	 * also matches the phone's digits ("5550101" finds "(555) 010-1"). Use after clients().
	 */
	public static function scopeClientMatching( QueryBuilder $query, string $term ): QueryBuilder {
		$term = trim( $term );

		if ( '' === $term ) {
			return $query;
		}

		$like     = QueryBuilder::like( $term );
		$digits   = (string) preg_replace( '/\D+/', '', $term );
		$bindings = [ $like, $like, $like ];
		$phone    = '';

		if ( '' !== $digits && ! preg_match( '/\p{L}/u', $term ) ) {
			$phone      = " OR REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '(', ''), ')', ''), '+', ''), '.', '') LIKE %s";
			$bindings[] = '%' . $digits . '%';
		}

		return $query
			->selectRaw( "SUM(name LIKE %s OR email LIKE %s OR phone LIKE %s{$phone}) AS matches", $bindings )
			->having( 'matches', '>', 0 );
	}

	/**
	 * The Clients directory: clients( $now ) searched, filtered (all|returning|unbooked) and
	 * sorted (CLIENT_SORTABLE keys; default nearest next booking first). Clients without a
	 * last/next booking are last in both directions; ties go by name, then newest record.
	 */
	public static function scopeClientDirectory( QueryBuilder $query, string $search, string $filter, string $sort, string $direction, ?string $now = null ): QueryBuilder {
		$now = $now ?? gmdate( 'Y-m-d H:i:s' );
		$query->clients( $now )->clientMatching( $search );

		if ( 'returning' === $filter ) {
			$query->returning();
		} elseif ( 'unbooked' === $filter ) {
			$query->withoutNextBooking();
		}

		$sort      = isset( self::CLIENT_SORTABLE[ $sort ] ) ? $sort : 'next';
		$direction = 'desc' === strtolower( $direction ) ? 'desc' : 'asc';

		if ( 'last' === $sort || 'next' === $sort ) {
			// MySQL cannot order by an expression over an aggregate alias, so the NULL flag is its own column.
			[ $date, $bindings ] = self::slotDate( $sort, $now );
			$query->selectRaw( "{$date} IS NULL AS sort_missing", $bindings )
				->orderBy( 'sort_missing', 'ASC' )
				->orderBy( self::CLIENT_SORTABLE[ $sort ], strtoupper( $direction ) );
		} else {
			$query->sortBy( $sort, $direction, self::CLIENT_SORTABLE );
		}

		return $query->orderBy( 'client_name', 'ASC' )->orderBy( 'latest_id', 'DESC' );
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
			->orderBy( 'id', 'ASC' )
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

		$byDate   = [];
		$bookings = static::holdingSlot()
			->with( 'bookingType' )
			->whereBetween( 'start_local', $firstDay, $lastDay )
			->when( null !== $excludeId, static fn ( $q ) => $q->where( 'id', '!=', $excludeId ) )
			->get();

		foreach ( $bookings as $booking ) {
			$byDate[ substr( $booking->start_local, 0, 10 ) ][] = [
				substr( $booking->start_local, 11 ),
				substr( $booking->end_local, 11 ),
				$booking->ownBufferMinutes(),
			];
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

	/** Whether this holds a time that has not started yet. */
	public function isUpcoming(): bool {
		return BookingStatus::holdsSlot( $this->status ) && $this->start_utc >= gmdate( 'Y-m-d H:i:s' );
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
