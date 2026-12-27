<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models\Concerns;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\Core\Database\QueryBuilder;

/**
 * Groups bookings into clients: everyone who booked, by email.
 *
 * @since 1.0.0
 */
trait QueriesClients {

	/**
	 * Non-expired bookings grouped by case-insensitive email: `bookings_count`, `total_paid`,
	 * `confirmed_count`, `last_booking` / `next_booking` (slot-holding bookings only),
	 * `first_booking`, the newest booking's id as `latest_id` and name as `client_name`, and
	 * `activity_utc`. Filter with having(), page with paginate().
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @param string|null  $now   Moment to count as now, null for the current time.
	 * @return QueryBuilder
	 */
	public static function scopeClients( QueryBuilder $query, ?string $now = null ): QueryBuilder {
		$now = $now ?? gmdate( 'Y-m-d H:i:s' );

		[ $last, $lastBindings ] = self::slotDate( 'last', $now );
		[ $next, $nextBindings ] = self::slotDate( 'next', $now );

		return $query
			->where( 'status', '!=', BookingStatus::EXPIRED )
			->selectRaw( 'LOWER(email) AS client_key, MAX(id) AS latest_id, COUNT(*) AS bookings_count' )
			->selectRaw( 'SUM(CASE WHEN currency = %s THEN paid_amount ELSE 0 END) AS total_paid', [ BusinessProfile::currency() ] )
			->selectRaw( 'MAX(start_utc) AS activity_utc, MIN(start_local) AS first_booking' )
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
	 * @since 1.0.0
	 *
	 * @param string $which 'last' or 'next'.
	 * @param string $now   Moment to count as now, Y-m-d H:i:s in UTC.
	 * @return array{0: string, 1: array} SQL and its bindings.
	 */
	private static function slotDate( string $which, string $now ): array {
		$holding = BookingStatus::HOLDING_SLOT;
		$in      = implode( ',', array_fill( 0, count( $holding ), '%s' ) );
		$sql     = $which === 'last'
			? "MAX(CASE WHEN start_utc < %s AND status IN ({$in}) THEN start_local END)"
			: "MIN(CASE WHEN start_utc >= %s AND status IN ({$in}) THEN start_local END)";

		return [ $sql, array_merge( [ $now ], $holding ) ];
	}

	/**
	 * Clients with at least two confirmed bookings. Use after clients().
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @return QueryBuilder
	 */
	public static function scopeReturning( QueryBuilder $query ): QueryBuilder {
		return $query->having( 'confirmed_count', '>=', 2 );
	}

	/**
	 * Clients with no upcoming slot-holding booking. Use after clients().
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @return QueryBuilder
	 */
	public static function scopeWithoutNextBooking( QueryBuilder $query ): QueryBuilder {
		return $query->having( 'next_booking', null );
	}

	/**
	 * Clients with a booking whose name, email or phone contains $term; a term without letters
	 * also matches the phone's digits ("5550101" finds "(555) 010-1"). Use after clients().
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @param string       $term  Text to look for.
	 * @return QueryBuilder
	 */
	public static function scopeClientMatching( QueryBuilder $query, string $term ): QueryBuilder {
		$term = trim( $term );

		if ( $term === '' ) {
			return $query;
		}

		$like     = QueryBuilder::like( $term );
		$digits   = (string) preg_replace( '/\D+/', '', $term );
		$bindings = [ $like, $like, $like ];
		$phone    = '';

		if ( $digits !== '' && ! preg_match( '/\p{L}/u', $term ) ) {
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
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query     The query to add to.
	 * @param string       $search    Text to look for in name, email and phone.
	 * @param string       $filter    'all', 'returning' or 'unbooked'.
	 * @param string       $sort      A key of Booking::CLIENT_SORTABLE.
	 * @param string       $direction 'asc' or 'desc'.
	 * @param string|null  $now       Moment to count as now, null for the current time.
	 * @return QueryBuilder
	 */
	public static function scopeClientDirectory( QueryBuilder $query, string $search, string $filter, string $sort, string $direction, ?string $now = null ): QueryBuilder {
		$now = $now ?? gmdate( 'Y-m-d H:i:s' );
		$query->clients( $now )->clientMatching( $search );

		if ( $filter === 'returning' ) {
			$query->returning();
		} elseif ( $filter === 'unbooked' ) {
			$query->withoutNextBooking();
		}

		$sort      = isset( self::CLIENT_SORTABLE[ $sort ] ) ? $sort : 'next';
		$direction = strtolower( $direction ) === 'desc' ? 'desc' : 'asc';

		if ( $sort === 'last' || $sort === 'next' ) {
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
}
