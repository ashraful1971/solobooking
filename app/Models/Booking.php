<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\DTOs\BookingFilters;
use Techimium\SoloBooking\App\Models\Concerns\ChecksAvailability;
use Techimium\SoloBooking\App\Models\Concerns\QueriesAgenda;
use Techimium\SoloBooking\App\Models\Concerns\QueriesClients;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Database\Model;
use Techimium\SoloBooking\Core\Database\QueryBuilder;
use Techimium\SoloBooking\Core\Database\Relation;

/**
 * An appointment.
 *
 * @since 1.0.0
 * @method static QueryBuilder holdingSlot()
 * @method static QueryBuilder awaitingCard( string $createdBefore )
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

	use QueriesClients;
	use QueriesAgenda;
	use ChecksAvailability;

	/**
	 * Table without the WordPress prefix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected static string $tableName = 'sb_bookings';

	/**
	 * Whether created_at and updated_at are maintained.
	 *
	 * @since 1.0.0
	 * @var bool
	 */
	protected static bool $timestamps = true;

	/**
	 * Columns that may be written; others are ignored.
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	protected static array $fillable = [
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

	/**
	 * Columns left out of toArray().
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	protected static array $hidden = [ 'manage_seed' ];

	/**
	 * Client directory sort keys → aggregate aliases of scopeClients().
	 *
	 * @since 1.0.0
	 */
	public const CLIENT_SORTABLE = [
		'name'  => 'client_name',
		'count' => 'bookings_count',
		'last'  => 'last_booking',
		'next'  => 'next_booking',
		'paid'  => 'total_paid',
	];

	/**
	 * Sort keys the API accepts => the columns they sort by.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	protected static array $sortable = [
		'date'    => 'start_utc',
		'client'  => 'name',
		'status'  => 'status',
		'amount'  => 'amount',
		'created' => 'created_at',
	];

	/**
	 * Types columns are converted to when read.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	protected static array $casts = [
		'id'              => 'int',
		'booking_type_id' => 'int',
		'payment_id'      => 'int',
		'amount'          => 'int',
		'paid_amount'     => 'int',
	];

	/**
	 * Get the translated message shown when a record does not exist.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public static function notFoundMessage(): string {
		return __( 'Booking not found.', 'solo-booking' );
	}

	/**
	 * Bookings that currently hold their time slot.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @return QueryBuilder
	 */
	public static function scopeHoldingSlot( QueryBuilder $query ): QueryBuilder {
		return $query->whereIn( 'status', BookingStatus::HOLDING_SLOT );
	}

	/**
	 * Bookings that hold their time while their card payment has not arrived.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query         The query to add to.
	 * @param string       $createdBefore Only bookings made before this UTC time, Y-m-d H:i:s.
	 * @return QueryBuilder
	 */
	public static function scopeAwaitingCard( QueryBuilder $query, string $createdBefore ): QueryBuilder {
		return $query->holdingSlot()
			->where( 'created_at', '<', $createdBefore )
			->whereHas( 'payment', static fn ( QueryBuilder $payment ) => $payment->cardPending() );
	}

	/**
	 * Bookings starting inside a business-local period.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query  The query to add to.
	 * @param Period       $period Business-local days to cover.
	 * @return QueryBuilder
	 */
	public static function scopeStartingIn( QueryBuilder $query, Period $period ): QueryBuilder {
		return $query->whereRange( 'start_utc', ...$period->bounds() );
	}

	/**
	 * Bookings starting at or after a UTC instant.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @param string       $utc   UTC time, Y-m-d H:i:s.
	 * @return QueryBuilder
	 */
	public static function scopeStartingFrom( QueryBuilder $query, string $utc ): QueryBuilder {
		return $query->where( 'start_utc', '>=', $utc );
	}

	/**
	 * Bookings created inside a business-local period.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query  The query to add to.
	 * @param Period       $period Business-local days to cover.
	 * @return QueryBuilder
	 */
	public static function scopeCreatedIn( QueryBuilder $query, Period $period ): QueryBuilder {
		return $query->whereRange( 'created_at', ...$period->bounds() );
	}

	/**
	 * Everything except abandoned card checkouts.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @return QueryBuilder
	 */
	public static function scopeNotExpired( QueryBuilder $query ): QueryBuilder {
		return $query->where( 'status', '!=', BookingStatus::EXPIRED );
	}

	/**
	 * IDs of bookings whose customer name, email, phone or booking type's name contains $term.
	 *
	 * @since 1.0.0
	 *
	 * @param string $term Text to look for.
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
	 * @since 1.0.0
	 *
	 * @param string $email   Email address.
	 * @param int    $page    Page number, starting at 1.
	 * @param int    $perPage Rows per page.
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
	 * Whether this holds a time that has not started yet.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	public function isUpcoming(): bool {
		return BookingStatus::holdsSlot( $this->status ) && $this->start_utc >= gmdate( 'Y-m-d H:i:s' );
	}

	/**
	 * The booking type's own buffer after a booking; 0 when it has none (or the type is gone).
	 *
	 * @since 1.0.0
	 *
	 * @return int
	 */
	public function ownBufferMinutes(): int {
		$type = $this->bookingType;

		return $type ? $type->buffer_time : 0;
	}

	/**
	 * The booked service.
	 *
	 * @since 1.0.0
	 *
	 * @return Relation
	 */
	protected function bookingType(): Relation {
		return $this->belongsTo( BookingType::class, 'booking_type_id' );
	}

	/**
	 * The payment for this booking.
	 *
	 * @since 1.0.0
	 *
	 * @return Relation
	 */
	protected function payment(): Relation {
		return $this->belongsTo( Payment::class, 'payment_id' );
	}
}
