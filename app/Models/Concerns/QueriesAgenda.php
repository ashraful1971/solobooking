<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models\Concerns;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\DTOs\BookingFilters;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Database\QueryBuilder;

/**
 * The admin agenda: its views, filters, counts and paging.
 *
 * @since 1.0.0
 */
trait QueriesAgenda {

	/**
	 * What the owner may need to act on: card checkouts still in flight, and finished
	 * appointments whose cash has not been collected.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query  The query to add to.
	 * @param string       $nowUtc Current UTC time, Y-m-d H:i:s.
	 * @return QueryBuilder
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

	/**
	 * One status tab of the admin list; '' or 'all' keeps every status.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query  The query to add to.
	 * @param string       $status One of the BookingStatus constants, '' or 'all' for any.
	 * @return QueryBuilder
	 */
	public static function scopeStatus( QueryBuilder $query, string $status ): QueryBuilder {
		return $query->when( $status !== '' && $status !== 'all', static fn ( $q ) => $q->where( 'status', $status ) );
	}

	/**
	 * Bookings whose customer name, email, phone or booking type's name contains $term; a blank term keeps all.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @param string       $term  Text to look for.
	 * @return QueryBuilder
	 */
	public static function scopeMatching( QueryBuilder $query, string $term ): QueryBuilder {
		$term = trim( $term );

		if ( $term === '' ) {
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
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query  The query to add to.
	 * @param string       $view   One of BookingFilters::VIEWS.
	 * @param string       $nowUtc Current UTC time, Y-m-d H:i:s.
	 * @return QueryBuilder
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

	/**
	 * Bookings of one service; null keeps every service.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query         The query to add to.
	 * @param int|null     $bookingTypeId Id of the service.
	 * @return QueryBuilder
	 */
	public static function scopeOfType( QueryBuilder $query, ?int $bookingTypeId ): QueryBuilder {
		return $query->when( $bookingTypeId !== null, static fn ( $q ) => $q->where( 'booking_type_id', $bookingTypeId ) );
	}

	/**
	 * The admin agenda's filters and view order; the list, its export and locate all use it.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder   $query   The query to add to.
	 * @param BookingFilters $filters What to include.
	 * @return QueryBuilder
	 */
	public static function scopeFiltered( QueryBuilder $query, BookingFilters $filters ): QueryBuilder {
		return $query->inView( $filters->view, $filters->nowUtc )
			->status( (string) $filters->status )
			->matching( $filters->search )
			->ofType( $filters->bookingTypeId )
			->when( $filters->date !== null, static fn ( $q ) => $q->startingIn( $filters->date ) );
	}

	/**
	 * Header and tab counts over the whole calendar, ignoring any filter.
	 *
	 * @since 1.0.0
	 *
	 * @param string $nowUtc Current UTC time, Y-m-d H:i:s.
	 * @param Period $today  The current business-local day.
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
	 *
	 * @since 1.0.0
	 *
	 * @param int            $id      Id of the record.
	 * @param BookingFilters $filters What to include.
	 * @param int            $perPage Rows per page.
	 * @return int|null
	 */
	public static function pageOf( int $id, BookingFilters $filters, int $perPage ): ?int {
		if ( ! in_array( $filters->view, [ 'upcoming', 'pending', 'past' ], true ) ) {
			return null;
		}

		$booking = static::query()->filtered( $filters )->where( 'id', $id )->first();

		if ( $booking === null ) {
			return null;
		}

		$before = $filters->view === 'past' ? '>' : '<';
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
}
