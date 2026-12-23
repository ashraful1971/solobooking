<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Support\TileColor;
use Techimium\SoloBooking\Core\Database\Model;
use Techimium\SoloBooking\Core\Database\QueryBuilder;
use Techimium\SoloBooking\Core\Database\Relation;

/**
 * @method static QueryBuilder offered()
 * @method static QueryBuilder status( string $status )
 * @method static QueryBuilder matching( string $term )
 */
class BookingType extends Model {

	protected static $table_name = 'sb_booking_types';

	protected static $fillable = array( 'name', 'description', 'price', 'duration', 'deposit_type', 'deposit_amount', 'buffer_time', 'active', 'tile_color' );

	protected static $sortable = array( 'created' => 'id' );

	protected static $casts = array(
		'id'             => 'int',
		'price'          => 'int',
		'duration'       => 'int',
		'deposit_amount' => 'int',
		'buffer_time'    => 'int',
		'active'         => 'bool',
	);

	public static function notFoundMessage(): string {
		return __( 'Service not found.', 'solo-booking' );
	}

	/** Types still offered to customers (archived ones have active = 0). */
	public static function scopeOffered( QueryBuilder $query ): QueryBuilder {
		return $query->where( 'active', 1 );
	}

	/** One tab of the admin list: 'active', 'hidden' (inactive or archived) or anything else for all. */
	public static function scopeStatus( QueryBuilder $query, string $status ): QueryBuilder {
		return $query->when( 'active' === $status || 'hidden' === $status, static fn ( $q ) => $q->where( 'active', 'active' === $status ? 1 : 0 ) );
	}

	/** Types whose name contains $term; a blank term keeps all. */
	public static function scopeMatching( QueryBuilder $query, string $term ): QueryBuilder {
		return $query->search( array( 'name' ), $term );
	}

	/** @return array{all:int,active:int,hidden:int} The whole catalogue, whatever the list filters. */
	public static function counts(): array {
		$by     = static::query()->countBy( 'active' );
		$active = (int) ( $by['1'] ?? 0 );
		$hidden = (int) ( $by['0'] ?? 0 );

		return array(
			'all'    => $active + $hidden,
			'active' => $active,
			'hidden' => $hidden,
		);
	}

	/** Give this service its tile colour, avoiding the colours of services that share its initial. */
	public function assignTileColor(): self {
		$others = array_map(
			static fn ( self $other ) => array(
				'name'       => (string) $other->name,
				'tile_color' => $other->tile_color,
			),
			static::query()->where( 'id', '!=', $this->id )->get()
		);

		return $this->update( array( 'tile_color' => TileColor::pick( (int) $this->id, (string) $this->name, $others ) ) );
	}

	protected function bookings(): Relation {
		return $this->hasMany( Booking::class, 'booking_type_id' );
	}
}
