<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\Core\QueryBuilder;
use Techimium\SoloBooking\Enums\BookingStatus;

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
	public static function holdingSlot(): QueryBuilder {
		return static::query()->where_in( 'status', array( BookingStatus::APPROVED, BookingStatus::PENDING ) );
	}

	/**
	 * IDs of bookings whose customer name, email, phone or booking type's name contains $term.
	 *
	 * @return int[]
	 */
	public static function search( string $term ): array {
		$like    = QueryBuilder::like( $term );
		$typeIds = BookingType::query()->where( 'name', 'LIKE', $like )->pluck( 'id' );

		return array_map(
			'intval',
			static::query()
				->where( 'name', 'LIKE', $like )
				->or_where( 'email', 'LIKE', $like )
				->or_where( 'phone', 'LIKE', $like )
				->or_where( 'booking_type_id', 'IN', array_map( 'intval', $typeIds ) )
				->pluck( 'id' )
		);
	}

	/**
	 * One page of clients: bookings grouped by case-insensitive email, most recent
	 * booking first. Name and phone come from the client's latest booking; a client is
	 * listed when any of their bookings matches $search. Expired (abandoned checkout) bookings are ignored. Last and next booking only
	 * consider bookings that hold their slot.
	 *
	 * @return array{results: array[], total: int}
	 */
	public static function clientAggregates( string $search, int $page, int $perPage ): array {
		$table   = static::tableName();
		$holding = array( BookingStatus::APPROVED, BookingStatus::PENDING );
		$now     = gmdate( 'Y-m-d H:i:s' );
		$like    = QueryBuilder::like( $search );
		$having  = '' === $search ? '' : ' HAVING SUM(name LIKE %s OR email LIKE %s OR phone LIKE %s) > 0';
		$filter  = '' === $search ? array() : array( $like, $like, $like );

		$groups = "SELECT LOWER(email) AS client_key, MAX(id) AS latest_id, COUNT(*) AS bookings_count,
				SUM(paid_amount) AS total_paid, MAX(start_utc) AS activity_utc,
				MAX(CASE WHEN start_utc < %s AND status IN (%s, %s) THEN start_local END) AS last_booking,
				MIN(CASE WHEN start_utc >= %s AND status IN (%s, %s) THEN start_local END) AS next_booking
			FROM {$table} WHERE status != %s GROUP BY LOWER(email){$having}";
		$bound  = array_merge( array( $now ), $holding, array( $now ), $holding, array( BookingStatus::EXPIRED ), $filter );

		$rows  = QueryBuilder::raw(
			"SELECT g.client_key, g.bookings_count, g.total_paid, g.last_booking, g.next_booking, l.name, l.phone, l.email
			FROM ({$groups}) g JOIN {$table} l ON l.id = g.latest_id
			ORDER BY g.activity_utc DESC, g.latest_id DESC LIMIT %d OFFSET %d",
			array_merge( $bound, array( $perPage, ( max( 1, $page ) - 1 ) * $perPage ) )
		);
		$total = QueryBuilder::raw( "SELECT COUNT(*) AS total FROM ({$groups}) g", $bound );

		return array(
			'results' => array_map(
				static function ( $row ) {
					return array(
						'name'           => $row->name,
						'phone'          => $row->phone,
						'email'          => $row->email,
						'bookings_count' => (int) $row->bookings_count,
						'total_paid'     => (int) $row->total_paid,
						'last_booking'   => $row->last_booking,
						'next_booking'   => $row->next_booking,
					);
				},
				(array) $rows
			),
			'total'   => (int) $total[0]->total,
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

	/** Bookings matching the admin list's status tab ('' or 'all' for every status) and search term. */
	public static function filtered( string $status, string $search ): QueryBuilder {
		$query  = static::query();
		$search = trim( $search );

		if ( '' !== $status && 'all' !== $status ) {
			$query = $query->where( 'status', $status );
		}

		if ( '' !== $search ) {
			$query = $query->where_in( 'id', static::search( $search ) );
		}

		return $query;
	}

	/** @return array<string,int> Booking count per status, across the full dataset. */
	public static function countsByStatus(): array {
		return static::query()->countBy( 'status' );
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
	 * the booking type's own buffer (0 when it has none).
	 */
	public static function getBookedSlotsForMonth( int $month, int $year ): array {
		$firstDay = sprintf( '%04d-%02d-01 00:00:00', $year, $month );
		$lastDay  = sprintf( '%04d-%02d-%02d 23:59:59', $year, $month, (int) ( new DateTimeImmutable( $firstDay ) )->format( 't' ) );

		$byDate = array();
		foreach ( static::holdingSlot()->with( 'bookingType' )->where_between( 'start_local', $firstDay, $lastDay )->get() as $booking ) {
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
