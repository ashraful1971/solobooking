<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Database\Model;
use Techimium\SoloBooking\Core\Database\QueryBuilder;
use Techimium\SoloBooking\Core\Database\Relation;

/**
 * A payment's effective date is when the money was received (`paid_at`), else when the attempt
 * was created. Net receipts are completed payments less `refunded_amount`.
 *
 * @method static QueryBuilder cashPending()
 * @method static QueryBuilder received()
 * @method static QueryBuilder inPeriod( Period $period )
 * @method static QueryBuilder receivedIn( Period $period )
 * @method static QueryBuilder state( string $state )
 * @method static QueryBuilder method( string $method )
 * @method static QueryBuilder matching( string $term )
 * @method static QueryBuilder cashToCollect( string $nowUtc )
 * @method static QueryBuilder forList()
 */
class Payment extends Model {

	/** What the owner sees: the stored status, except pending on a booking that no longer holds its slot. */
	public const STATES = array( 'pending', 'completed', 'rejected', 'refunded', 'closed' );

	protected static $table_name = 'sb_payments';

	protected static $timestamps = true;

	protected static $fillable = array( 'amount', 'method', 'transaction_id', 'status', 'data', 'paid_at', 'refunded_amount' );

	protected static $sortable = array(
		'date'   => 'occurred_at',
		'client' => 'client_name',
		'method' => 'method',
		'status' => 'status',
		'amount' => 'amount',
	);

	protected static $casts = array(
		'id'              => 'int',
		'amount'          => 'int',
		'refunded_amount' => 'int',
		'data'            => 'json',
	);

	/** Cash the owner has not yet confirmed as collected. */
	public static function scopeCashPending( QueryBuilder $query ): QueryBuilder {
		return $query->where( 'method', PaymentMethod::CASH )->where( 'status', PaymentStatus::PENDING );
	}

	/** Money kept: completed payments (a full refund turns the status to refunded). */
	public static function scopeReceived( QueryBuilder $query ): QueryBuilder {
		return $query->where( 'status', PaymentStatus::COMPLETED );
	}

	/** Net receipts by receipt time only (no created_at fallback): the Payments summary and the dashboard share it. */
	public static function scopeReceivedIn( QueryBuilder $query, Period $period ): QueryBuilder {
		return $query->received()->where_range( 'paid_at', ...$period->bounds() );
	}

	/** Payments whose effective date falls inside the period's UTC bounds. */
	public static function scopeInPeriod( QueryBuilder $query, Period $period ): QueryBuilder {
		[ $start, $end ] = $period->bounds();

		return $query->where_group(
			static function ( QueryBuilder $group ) use ( $start, $end ) {
				$group->where_range( 'paid_at', $start, $end )->or_where_group(
					static fn ( QueryBuilder $created ) => $created->where( 'paid_at', null )->where_range( 'created_at', $start, $end )
				);
			}
		);
	}

	/** One of STATES; '' or 'all' keeps every payment. */
	public static function scopeState( QueryBuilder $query, string $state ): QueryBuilder {
		switch ( $state ) {
			case 'pending':
				return $query->where( 'status', PaymentStatus::PENDING )
					->where_has( 'booking', static fn ( QueryBuilder $booking ) => $booking->holdingSlot() );
			case 'closed':
				return $query->where( 'status', PaymentStatus::PENDING )
					->where_doesnt_have( 'booking', static fn ( QueryBuilder $booking ) => $booking->holdingSlot() );
			case PaymentStatus::COMPLETED:
			case PaymentStatus::REJECTED:
			case PaymentStatus::REFUNDED:
				return $query->where( 'status', $state );
			default:
				return $query;
		}
	}

	/** stripe | cash; '' keeps both. */
	public static function scopeMethod( QueryBuilder $query, string $method ): QueryBuilder {
		return $query->when( '' !== $method, static fn ( $q ) => $q->where( 'method', $method ) );
	}

	/**
	 * Payments whose booking's client or service matches $term, whose transaction id contains it,
	 * or whose reference (`P-<id>` or the bare id) it is. A blank term keeps all.
	 */
	public static function scopeMatching( QueryBuilder $query, string $term ): QueryBuilder {
		$term = trim( $term );

		if ( '' === $term ) {
			return $query;
		}

		$like       = QueryBuilder::like( $term );
		$paymentIds = array_map( 'intval', Booking::query()->matching( $term )->where( 'payment_id', '!=', null )->pluck( 'payment_id' ) );
		$reference  = preg_match( '/^(?:P-)?(\d+)$/i', $term, $match ) ? (int) $match[1] : null;

		return $query->where_group(
			static function ( QueryBuilder $group ) use ( $like, $paymentIds, $reference ) {
				$group->or_where( 'transaction_id', 'LIKE', $like )
					->or_where( 'id', 'IN', $paymentIds )
					->when( null !== $reference, static fn ( $q ) => $q->or_where( 'id', $reference ) );
			}
		);
	}

	/** Pending cash on a booking that still holds its slot and has not ended yet. */
	public static function scopeCashToCollect( QueryBuilder $query, string $nowUtc ): QueryBuilder {
		return $query->cashPending()->where_has(
			'booking',
			static fn ( QueryBuilder $booking ) => $booking->holdingSlot()->where( 'end_utc', '>', $nowUtc )
		);
	}

	/**
	 * Every column plus the sort aliases `occurred_at` (effective date), `client_name` and
	 * `appointment_utc` (from the linked booking), with the booking loaded.
	 */
	public static function scopeForList( QueryBuilder $query ): QueryBuilder {
		$payments = static::tableName();
		$bookings = Booking::tableName();
		$first    = "FROM {$bookings} WHERE {$bookings}.payment_id = {$payments}.id ORDER BY {$bookings}.id LIMIT 1";

		return $query->select( array( $payments . '.*' ) )
			->select_raw( 'COALESCE(paid_at, created_at) AS occurred_at' )
			->select_raw( "(SELECT name {$first}) AS client_name" )
			->select_raw( "(SELECT start_utc {$first}) AS appointment_utc" )
			->with( 'booking' );
	}

	/** Amount kept after refunds, in minor units; 0 unless completed. */
	public function netAmount(): int {
		return PaymentStatus::COMPLETED === $this->status ? max( 0, (int) $this->amount - (int) $this->refunded_amount ) : 0;
	}

	/** One of STATES. */
	public function displayState(): string {
		if ( PaymentStatus::PENDING !== $this->status ) {
			return (string) $this->status;
		}

		$booking = $this->booking;

		return $booking && in_array( $booking->status, BookingStatus::HOLDING_SLOT, true ) ? 'pending' : 'closed';
	}

	protected function booking(): Relation {
		return $this->hasOne( Booking::class, 'payment_id' );
	}
}
