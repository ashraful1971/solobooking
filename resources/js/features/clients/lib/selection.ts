import type { Client } from '@/types/api';

/**
 * The client whose profile shows. An explicit choice survives refetches (and may be off the
 * current page, e.g. a client just booked); without one, the first row of the page.
 * Filter, search, sort and paging clear the choice; so does a profile 404.
 * @param results
 * @param selectedEmail
 */
export const resolveSelection = (
	results: Pick< Client, 'email' >[],
	selectedEmail: string | null,
): string | null => selectedEmail ?? results[ 0 ]?.email ?? null;

export const sameClient = ( a: string | null, b: string | null ): boolean =>
	a !== null && b !== null && a.toLowerCase() === b.toLowerCase();
