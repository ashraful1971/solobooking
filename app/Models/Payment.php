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
 * @since 1.0.0
 * @method static QueryBuilder cashPending()
 * @method static QueryBuilder cardPending()
 * @method static QueryBuilder received()
 * @method static QueryBuilder inCurrency( string $currency )
 * @method static QueryBuilder inPeriod( Period $period )
 * @method static QueryBuilder receivedIn( Period $period )
 * @method static QueryBuilder state( string $state )
 * @method static QueryBuilder method( string $method )
 * @method static QueryBuilder matching( string $term )
 * @method static QueryBuilder cashToCollect( string $nowUtc )
 * @method static QueryBuilder forList()
 */
class Payment extends Model {

	/**
	 * What the owner sees: the stored status, except pending on a booking that no longer holds its slot.
	 *
	 * @since 1.0.0
	 */
	public const STATES = [ 'pending', 'completed', 'rejected', 'refunded', 'closed' ];

	/**
	 * Table without the WordPress prefix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected static string $tableName = 'sb_payments';

	/**
	 * Columns that may be written; others are ignored.
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	protected static array $fillable = [ 'booking_id', 'purpose', 'amount', 'refunded_amount', 'currency', 'method', 'transaction_id', 'status', 'data', 'paid_at' ];

	/**
	 * Sort keys the API accepts => the columns they sort by.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	protected static array $sortable = [
		'date'   => 'occurred_at',
		'client' => 'client_name',
		'method' => 'method',
		'status' => 'status',
		'amount' => 'amount',
	];

	/**
	 * Types columns are converted to when read.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	protected static array $casts = [
		'id'              => 'int',
		'booking_id'      => 'int',
		'amount'          => 'int',
		'refunded_amount' => 'int',
		'data'            => 'json',
	];

	/**
	 * Cash the owner has not yet confirmed as collected.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @return QueryBuilder
	 */
	public static function scopeCashPending( QueryBuilder $query ): QueryBuilder {
		return $query->where( 'method', PaymentMethod::CASH )->where( 'status', PaymentStatus::PENDING );
	}

	/**
	 * Card payments that have not arrived.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @return QueryBuilder
	 */
	public static function scopeCardPending( QueryBuilder $query ): QueryBuilder {
		return $query->where( 'method', PaymentMethod::STRIPE )->where( 'status', PaymentStatus::PENDING );
	}

	/**
	 * Money kept: completed payments (a full refund turns the status to refunded).
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @return QueryBuilder
	 */
	public static function scopeReceived( QueryBuilder $query ): QueryBuilder {
		return $query->where( 'status', PaymentStatus::COMPLETED );
	}

	/**
	 * Only payments in one currency: amounts in different ones cannot be added up.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query    The query to add to.
	 * @param string       $currency ISO currency code.
	 * @return QueryBuilder
	 */
	public static function scopeInCurrency( QueryBuilder $query, string $currency ): QueryBuilder {
		return $query->where( 'currency', $currency );
	}

	/**
	 * Net receipts by receipt time only (no created_at fallback): the Payments summary and the dashboard share it.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query  The query to add to.
	 * @param Period       $period Business-local days to cover.
	 * @return QueryBuilder
	 */
	public static function scopeReceivedIn( QueryBuilder $query, Period $period ): QueryBuilder {
		return $query->received()->whereRange( 'paid_at', ...$period->bounds() );
	}

	/**
	 * Payments whose effective date falls inside the period's UTC bounds.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query  The query to add to.
	 * @param Period       $period Business-local days to cover.
	 * @return QueryBuilder
	 */
	public static function scopeInPeriod( QueryBuilder $query, Period $period ): QueryBuilder {
		[ $start, $end ] = $period->bounds();

		return $query->whereGroup(
			static function ( QueryBuilder $group ) use ( $start, $end ) {
				$group->whereRange( 'paid_at', $start, $end )->orWhereGroup(
					static fn ( QueryBuilder $created ) => $created->where( 'paid_at', null )->whereRange( 'created_at', $start, $end )
				);
			}
		);
	}

	/**
	 * One of STATES; '' or 'all' keeps every payment.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @param string       $state One of Payment::STATES.
	 * @return QueryBuilder
	 */
	public static function scopeState( QueryBuilder $query, string $state ): QueryBuilder {
		switch ( $state ) {
			case 'pending':
				return $query->where( 'status', PaymentStatus::PENDING )
					->whereHas( 'booking', static fn ( QueryBuilder $booking ) => $booking->holdingSlot() );
			case 'closed':
				return $query->where( 'status', PaymentStatus::PENDING )
					->whereDoesntHave( 'booking', static fn ( QueryBuilder $booking ) => $booking->holdingSlot() );
			case PaymentStatus::COMPLETED:
			case PaymentStatus::REJECTED:
			case PaymentStatus::REFUNDED:
				return $query->where( 'status', $state );
			default:
				return $query;
		}
	}

	/**
	 * stripe | cash; '' keeps both.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query  The query to add to.
	 * @param string       $method One of the PaymentMethod constants.
	 * @return QueryBuilder
	 */
	public static function scopeMethod( QueryBuilder $query, string $method ): QueryBuilder {
		return $query->when( $method !== '', static fn ( $q ) => $q->where( 'method', $method ) );
	}

	/**
	 * Payments whose booking's client or service matches $term, whose transaction id contains it,
	 * or whose reference (`P-<id>` or the bare id) it is. A blank term keeps all.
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

		$like       = QueryBuilder::like( $term );
		$bookingIds = Booking::search( $term );
		$reference  = preg_match( '/^(?:P-)?(\d+)$/i', $term, $match ) ? (int) $match[1] : null;

		return $query->whereGroup(
			static function ( QueryBuilder $group ) use ( $like, $bookingIds, $reference ) {
				$group->orWhere( 'transaction_id', 'LIKE', $like )
					->orWhere( 'booking_id', 'IN', $bookingIds )
					->when( $reference !== null, static fn ( $q ) => $q->orWhere( 'id', $reference ) );
			}
		);
	}

	/**
	 * Pending cash on a booking that still holds its slot and has not ended yet.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query  The query to add to.
	 * @param string       $nowUtc Current UTC time, Y-m-d H:i:s.
	 * @return QueryBuilder
	 */
	public static function scopeCashToCollect( QueryBuilder $query, string $nowUtc ): QueryBuilder {
		return $query->cashPending()->whereHas(
			'booking',
			static fn ( QueryBuilder $booking ) => $booking->holdingSlot()->where( 'end_utc', '>', $nowUtc )
		);
	}

	/**
	 * Every column plus the sort aliases `occurred_at` (effective date), `client_name` and
	 * `appointment_utc` (from the linked booking), with the booking loaded.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @return QueryBuilder
	 */
	public static function scopeForList( QueryBuilder $query ): QueryBuilder {
		$payments = static::tableName();
		$bookings = Booking::tableName();
		$booking  = "FROM {$bookings} WHERE {$bookings}.id = {$payments}.booking_id";

		return $query->select( [ $payments . '.*' ] )
			->selectRaw( 'COALESCE(paid_at, created_at) AS occurred_at' )
			->selectRaw( "(SELECT name {$booking}) AS client_name" )
			->selectRaw( "(SELECT start_utc {$booking}) AS appointment_utc" )
			->with( 'booking' );
	}

	/**
	 * Amount kept after refunds, in minor units; 0 unless completed.
	 *
	 * @since 1.0.0
	 *
	 * @return int
	 */
	public function netAmount(): int {
		return $this->status === PaymentStatus::COMPLETED ? max( 0, $this->amount - $this->refunded_amount ) : 0;
	}

	/**
	 * One of STATES.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function displayState(): string {
		if ( $this->status !== PaymentStatus::PENDING ) {
			return $this->status;
		}

		return BookingStatus::holdsSlot( $this->booking->status ) ? 'pending' : 'closed';
	}

	/**
	 * What the owner calls this payment: the gateway's id, else our own number.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function reference(): string {
		return $this->transaction_id ? (string) $this->transaction_id : 'P-' . $this->id;
	}

	/**
	 * When the money moved, or when the payment was created while it has not.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function occurredAt(): string {
		return (string) ( $this->paid_at ?? $this->created_at );
	}

	/**
	 * Whether the money arrived, even when it was given back later.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function wasReceived(): bool {
		return in_array( $this->status, [ PaymentStatus::COMPLETED, PaymentStatus::REFUNDED ], true );
	}

	/**
	 * Whether it was made in Stripe's test mode, so no real money moved.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function isTest(): bool {
		return ( $this->data['livemode'] ?? null ) === false;
	}

	/**
	 * Whether a card checkout for this may still be open.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function awaitsCard(): bool {
		return $this->method === PaymentMethod::STRIPE && $this->status === PaymentStatus::PENDING;
	}

	/**
	 * Whether the owner can still record this cash payment as collected.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function canBeMarkedPaid(): bool {
		return ! BookingStatus::isTerminal( $this->booking->status )
			&& $this->status === PaymentStatus::PENDING
			&& $this->method === PaymentMethod::CASH;
	}

	/**
	 * The booking this payment is for.
	 *
	 * @since 1.0.0
	 *
	 * @return Relation
	 */
	protected function booking(): Relation {
		return $this->belongsTo( Booking::class, 'booking_id' );
	}
}
