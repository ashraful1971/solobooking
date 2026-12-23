import type { ScheduleException } from '@/types/api';
import { clockToMinutes } from './hours';
import type { Draft, ExceptionType, PendingException } from './draft';

/** A saved or staged date entry as the list shows it. */
export interface DateEntry {
	key: string;
	/** Saved id; undefined for a staged entry. */
	id?: number;
	tempId?: string;
	type: ExceptionType;
	date: string;
	start: number;
	end: number;
	title: string;
}

export const savedEntry = ( exception: ScheduleException ): DateEntry => {
	const start = clockToMinutes( exception.start ) ?? 0;
	const end = exception.all_day ? 1440 : clockToMinutes( exception.end ) || 1440;
	return {
		key: `saved-${ exception.id }`,
		id: exception.id,
		type: exception.type,
		date: exception.date,
		start,
		end,
		title: exception.title ?? '',
	};
};

const stagedEntry = ( entry: PendingException ): DateEntry => ( { ...entry, key: entry.tempId } );

/**
 * Saved entries not staged for removal plus staged ones, by date and start.
 * @param saved
 * @param draft
 */
export const visibleEntries = ( saved: ScheduleException[], draft: Draft ): DateEntry[] =>
	[
		...saved.filter( exception => ! draft.deletes.includes( exception.id ) ).map( savedEntry ),
		...draft.creates.map( stagedEntry ),
	].sort( ( a, b ) => a.date.localeCompare( b.date ) || a.start - b.start );

export const overlapsSameType = (
	entries: DateEntry[],
	next: Omit< PendingException, 'tempId' >,
): boolean =>
	entries.some(
		entry =>
			entry.type === next.type &&
			entry.date === next.date &&
			entry.start < next.end &&
			entry.end > next.start,
	);
