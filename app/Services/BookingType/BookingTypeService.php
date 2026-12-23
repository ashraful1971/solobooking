<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\BookingType;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;

class BookingTypeService {

	private SlotService $slotService;

	public function __construct( SlotService $slotService ) {
		$this->slotService = $slotService;
	}

	public function create( array $data ): BookingType {
		$type = BookingType::create( $data )->assignTileColor();
		$this->slotService->flushCache();

		return $type;
	}

	public function update( int $id, array $data ): BookingType {
		$type = BookingType::findOrFail( $id )->update( $data );
		$this->slotService->flushCache();

		return $type;
	}

	/**
	 * A type with bookings is archived (active = 0) rather than deleted, so the
	 * foreign key holds and historical bookings keep their reference.
	 *
	 * @return bool True when the type was archived instead of deleted.
	 */
	public function delete( int $id ): bool {
		$type     = BookingType::findOrFail( $id );
		$archived = Booking::query()->where( 'booking_type_id', $id )->exists();

		if ( $archived ) {
			$type->update( array( 'active' => 0 ) );
		} else {
			$type->delete();
		}

		$this->slotService->flushCache();

		return $archived;
	}

	/** Whole-catalogue totals and the settings the Services screen needs next to the list. */
	public function listContext(): array {
		return array(
			'counts'  => BookingType::counts(),
			'context' => array(
				'default_buffer' => $this->slotService->defaultBufferMinutes(),
				'owner_name'     => (string) Option::get( 'name' ),
			),
		);
	}
}
