<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\BookingType;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\DTOs\BookingTypeFilters;
use Techimium\SoloBooking\App\DTOs\Pagination;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;

/**
 * Reads and changes services.
 *
 * @since 1.0.0
 */
class BookingTypeService {

	/**
	 * Computes free times.
	 *
	 * @since 1.0.0
	 * @var SlotService
	 */
	private SlotService $slotService;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param SlotService $slotService Computes free times.
	 */
	public function __construct( SlotService $slotService ) {
		$this->slotService = $slotService;
	}

	/**
	 * Get a page of services with their number of bookings.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingTypeFilters $filters    Which services, and in what order.
	 * @param Pagination         $pagination The page.
	 * @return array<string,mixed> Page envelope.
	 */
	public function list( BookingTypeFilters $filters, Pagination $pagination ): array {
		return BookingType::query()
			->status( $filters->status )
			->matching( $filters->search )
			->withCount( 'bookings' )
			->sortBy( 'created', $filters->direction )
			->paginate( $pagination->page, $pagination->perPage );
	}

	/**
	 * Get the services visitors can book.
	 *
	 * @since 1.0.0
	 *
	 * @return BookingType[]
	 */
	public function offered(): array {
		return BookingType::offered()->get();
	}

	/**
	 * Get a service.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Service id.
	 * @return BookingType
	 */
	public function find( int $id ): BookingType {
		return BookingType::findOrFail( $id );
	}

	/**
	 * Add a service.
	 *
	 * @since 1.0.0
	 *
	 * @param array $data Checked values by column.
	 * @return BookingType
	 */
	public function create( array $data ): BookingType {
		$type = BookingType::create( $data )->assignTileColor();
		$this->slotService->flushCache();

		return $type;
	}

	/**
	 * Change a service.
	 *
	 * @since 1.0.0
	 *
	 * @param int   $id   Id of the record.
	 * @param array $data Checked values by column.
	 * @return BookingType
	 */
	public function update( int $id, array $data ): BookingType {
		$type = BookingType::findOrFail( $id )->update( $data );
		$this->slotService->flushCache();

		return $type;
	}

	/**
	 * A type with bookings is archived (active = 0) rather than deleted, so the
	 * foreign key holds and historical bookings keep their reference.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Id of the record.
	 * @return bool True when the type was archived instead of deleted.
	 */
	public function delete( int $id ): bool {
		$type     = BookingType::findOrFail( $id );
		$archived = Booking::query()->where( 'booking_type_id', $id )->exists();

		if ( $archived ) {
			$type->update( [ 'active' => 0 ] );
		} else {
			$type->delete();
		}

		$this->slotService->flushCache();

		return $archived;
	}

	/**
	 * Whole-catalogue totals and the settings the Services screen needs next to the list.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function listContext(): array {
		return [
			'counts'  => BookingType::counts(),
			'context' => [
				'default_buffer' => $this->slotService->defaultBufferMinutes(),
				'owner_name'     => (string) Option::get( OptionName::NAME ),
			],
		];
	}
}
