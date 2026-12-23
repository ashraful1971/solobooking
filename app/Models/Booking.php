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

	use QueriesClients;
	use QueriesAgenda;
	use ChecksAvailability;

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
