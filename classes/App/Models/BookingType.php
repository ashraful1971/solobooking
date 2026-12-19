<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Models;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\QueryBuilder;

/**
 * @method static QueryBuilder offered()
 */
class BookingType extends Model {

	protected static $table_name = 'sb_booking_types';

	protected static $fillable = array( 'name', 'description', 'price', 'duration', 'deposit_type', 'deposit_amount', 'buffer_time', 'active' );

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

	protected function bookings(): Relation {
		return $this->hasMany( Booking::class, 'booking_type_id' );
	}
}
