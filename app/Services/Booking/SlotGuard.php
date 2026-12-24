<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Booking;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\DTOs\TimeSlot;
use Techimium\SoloBooking\App\Exceptions\SlotUnavailableException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\ScheduleException;
use Techimium\SoloBooking\App\Services\Schedule\SlotService;
use Techimium\SoloBooking\Core\Database\DB;

/**
 * Serializes booking writes so two requests can never claim the same time.
 *
 * Every write that sets a booking's time or settles its payment runs in here.
 *
 * @since 1.0.0
 */
class SlotGuard {

	/**
	 * Name of the database lock.
	 *
	 * @since 1.0.0
	 */
	private const LOCK = 'booking';

	/**
	 * Seconds to wait for the lock.
	 *
	 * @since 1.0.0
	 */
	private const LOCK_TIMEOUT = 5;

	/**
	 * Knows the buffer kept after bookings.
	 *
	 * @since 1.0.0
	 * @var SlotService
	 */
	private SlotService $slots;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param SlotService $slots Knows the buffer kept after bookings.
	 */
	public function __construct( SlotService $slots ) {
		$this->slots = $slots;
	}

	/**
	 * Run a write while no other booking write can run, in one transaction.
	 *
	 * @since 1.0.0
	 *
	 * @param callable $write The write; its return value is passed through.
	 * @return mixed
	 */
	public function run( callable $write ) {
		return DB::withLock( self::LOCK, self::LOCK_TIMEOUT, static fn () => DB::transaction( $write ) );
	}

	/**
	 * Run a write that takes a time slot, after checking under the lock that the slot is free.
	 *
	 * @since 1.0.0
	 *
	 * @param TimeSlot $slot          The time to take.
	 * @param int      $bufferMinutes Minutes to keep free after it.
	 * @param callable $write         The write; its return value is passed through.
	 * @param int|null $excludeId     Booking that already holds the slot, when moving or approving it.
	 * @return mixed
	 * @throws SlotUnavailableException When the time is taken or blocked.
	 */
	public function claim( TimeSlot $slot, int $bufferMinutes, callable $write, ?int $excludeId = null ) {
		return $this->run(
			function () use ( $slot, $bufferMinutes, $write, $excludeId ) {
				$this->assertFree( $slot, $bufferMinutes, $excludeId );

				return $write();
			}
		);
	}

	/**
	 * Check that no booking or time off overlaps the slot.
	 *
	 * @since 1.0.0
	 *
	 * @param TimeSlot $slot          The time to check.
	 * @param int      $bufferMinutes Minutes to keep free after it.
	 * @param int|null $excludeId     Booking to ignore.
	 * @return void
	 * @throws SlotUnavailableException When the time is taken or blocked.
	 */
	private function assertFree( TimeSlot $slot, int $bufferMinutes, ?int $excludeId ): void {
		if ( Booking::isBooked( $slot->start, $slot->end, $excludeId, $bufferMinutes, $this->slots->defaultBufferMinutes() ) ) {
			throw new SlotUnavailableException( esc_html__( 'This time slot is already booked.', 'solo-booking' ) );
		}

		if ( ScheduleException::overlapsBlock( $slot->start, $slot->end ) ) {
			throw new SlotUnavailableException( esc_html__( 'This time slot is unavailable.', 'solo-booking' ) );
		}
	}
}
