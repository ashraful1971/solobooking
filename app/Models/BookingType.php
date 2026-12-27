<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Support\Pricing;
use Techimium\SoloBooking\App\Support\TileColor;
use Techimium\SoloBooking\Core\Database\Model;
use Techimium\SoloBooking\Core\Database\QueryBuilder;
use Techimium\SoloBooking\Core\Database\Relation;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;

/**
 * A service that can be booked.
 *
 * @since 1.0.0
 * @method static QueryBuilder offered()
 * @method static QueryBuilder status( string $status )
 * @method static QueryBuilder matching( string $term )
 */
class BookingType extends Model {

	/**
	 * Table without the WordPress prefix.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected static string $tableName = 'sb_booking_types';

	/**
	 * Columns that may be written; others are ignored.
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	protected static array $fillable = [ 'name', 'description', 'price', 'duration', 'deposit_type', 'deposit_amount', 'buffer_time', 'active', 'tile_color', 'questions' ];

	/**
	 * Sort keys the API accepts => the columns they sort by.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	protected static array $sortable = [ 'created' => 'id' ];

	/**
	 * Types columns are converted to when read.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	protected static array $casts = [
		'id'             => 'int',
		'price'          => 'int',
		'duration'       => 'int',
		'deposit_amount' => 'int',
		'buffer_time'    => 'int',
		'active'         => 'bool',
		'questions'      => 'json',
	];

	/**
	 * Get the translated message shown when a record does not exist.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public static function notFoundMessage(): string {
		return __( 'Service not found.', 'solo-booking' );
	}

	/**
	 * Find the service a booking names. Requests check it first; this covers one deleted since.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Service id.
	 * @return self
	 * @throws ValidationException When it does not exist.
	 */
	public static function findOrInvalid( int $id ): self {
		$bookingType = static::find( $id );

		if ( $bookingType === null ) {
			throw new ValidationException( esc_html( static::notFoundMessage() ) );
		}

		return $bookingType;
	}

	/**
	 * Get the amount due when booking, in minor units.
	 *
	 * @since 1.0.0
	 *
	 * @return int
	 */
	public function deposit(): int {
		return Pricing::deposit( $this->price, $this->deposit_type, $this->deposit_amount );
	}

	/**
	 * Types still offered to customers (archived ones have active = 0).
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @return QueryBuilder
	 */
	public static function scopeOffered( QueryBuilder $query ): QueryBuilder {
		return $query->where( 'active', 1 );
	}

	/**
	 * One tab of the admin list: 'active', 'hidden' (inactive or archived) or anything else for all.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query  The query to add to.
	 * @param string       $status 'active', 'hidden', or anything else for all.
	 * @return QueryBuilder
	 */
	public static function scopeStatus( QueryBuilder $query, string $status ): QueryBuilder {
		return $query->when( $status === 'active' || $status === 'hidden', static fn ( $q ) => $q->where( 'active', $status === 'active' ? 1 : 0 ) );
	}

	/**
	 * Types whose name contains $term; a blank term keeps all.
	 *
	 * @since 1.0.0
	 *
	 * @param QueryBuilder $query The query to add to.
	 * @param string       $term  Text to look for.
	 * @return QueryBuilder
	 */
	public static function scopeMatching( QueryBuilder $query, string $term ): QueryBuilder {
		return $query->search( [ 'name' ], $term );
	}

	/**
	 * Count the services on each tab.
	 *
	 * @since 1.0.0
	 *
	 * @return array{all:int,active:int,hidden:int} The whole catalogue, whatever the list filters.
	 */
	public static function counts(): array {
		$by     = static::query()->countBy( 'active' );
		$active = (int) ( $by['1'] ?? 0 );
		$hidden = (int) ( $by['0'] ?? 0 );

		return [
			'all'    => $active + $hidden,
			'active' => $active,
			'hidden' => $hidden,
		];
	}

	/**
	 * Give this service its tile colour, avoiding the colours of services that share its initial.
	 *
	 * @since 1.0.0
	 *
	 * @return self
	 */
	public function assignTileColor(): self {
		$others = array_map(
			static fn ( self $other ) => [
				'name'       => $other->name,
				'tile_color' => $other->tile_color,
			],
			static::query()->where( 'id', '!=', $this->id )->get()
		);

		return $this->update( [ 'tile_color' => TileColor::pick( $this->id, $this->name, $others ) ] );
	}

	/**
	 * Bookings of this service.
	 *
	 * @since 1.0.0
	 *
	 * @return Relation
	 */
	protected function bookings(): Relation {
		return $this->hasMany( Booking::class, 'booking_type_id' );
	}
}
