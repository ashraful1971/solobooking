import { ApiError } from '@/lib/api';

export interface SlotConflict {
	date: string;
	time: string;
}

export interface CurrentSlot {
	date: string;
	time: string;
	bookingTypeId: number;
}

/**
 * "10:00:00-11:00:00" or "10:00" → "10:00".
 * @param slot
 */
export const slotTime = ( slot: string ): string => slot.split( '-' )[ 0 ].slice( 0, 5 );

export const monthOf = ( date: string ): string => date.slice( 0, 7 );

export const isSlotConflict = ( error: unknown ): boolean =>
	error instanceof ApiError && error.code === 'slot_unavailable';

/**
 * Start times to offer for a date: the server's open slots, plus the edited booking's own start
 * when the date and service are unchanged, minus a time that was just taken.
 * @param slots
 * @param date
 * @param bookingTypeId
 * @param current
 * @param conflict
 */
export function visibleChips(
	slots: string[],
	date: string,
	bookingTypeId: number,
	current: CurrentSlot | null,
	conflict: SlotConflict | null,
): string[] {
	const times = new Set( slots.map( slotTime ) );
	if ( current && current.date === date && current.bookingTypeId === bookingTypeId ) {
		times.add( current.time );
	}
	if ( conflict && conflict.date === date ) {
		times.delete( conflict.time );
	}
	return [ ...times ].sort();
}
