// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import type { Booking } from '@/types/api';
import { nextRefreshDelay } from './refresh';

const row = ( start: string, end: string ) => ( { start_local: start, end_utc: end } ) as Booking;

describe( 'nextRefreshDelay', () => {
	const now = Date.parse( '2026-12-16T15:00:00Z' );
	it( 'waits for the earliest end of a session today that is still running or ahead', () => {
		const rows = [
			row( '2026-12-16 08:00:00', '2026-12-16 14:00:00' ),
			row( '2026-12-16 09:30:00', '2026-12-16 15:30:00' ),
			row( '2026-12-16 11:00:00', '2026-12-16 17:00:00' ),
			row( '2026-12-17 09:00:00', '2026-12-17 15:10:00' ),
		];
		expect( nextRefreshDelay( rows, '2026-12-16', now ) ).toBe( 30 * 60000 );
	} );
	it( 'is null when nothing today is left', () => {
		expect(
			nextRefreshDelay(
				[ row( '2026-12-16 08:00:00', '2026-12-16 14:00:00' ) ],
				'2026-12-16',
				now,
			),
		).toBeNull();
	} );
} );
