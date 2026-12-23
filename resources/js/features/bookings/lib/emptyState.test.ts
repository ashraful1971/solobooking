// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { agendaEmptyKind } from './emptyState';

const base = {
	view: 'upcoming' as const,
	search: '',
	status: '',
	serviceId: null,
	date: null,
	today: '2026-12-16',
	pendingTotal: 0,
	dateOpen: true,
};

describe( 'agendaEmptyKind', () => {
	it( 'uses the day states for a date-only filter', () => {
		expect( agendaEmptyKind( { ...base, view: 'all', date: '2026-12-17' } ) ).toBe( 'open-day' );
		expect( agendaEmptyKind( { ...base, view: 'all', date: '2026-12-10' } ) ).toBe( 'past-day' );
		expect( agendaEmptyKind( { ...base, view: 'all', date: '2026-12-20', dateOpen: false } ) ).toBe(
			'closed-day',
		);
	} );
	it( 'is caught up on an empty Pending view', () => {
		expect( agendaEmptyKind( { ...base, view: 'pending' } ) ).toBe( 'caught-up' );
	} );
	it( 'falls back to no matches', () => {
		expect( agendaEmptyKind( { ...base, search: 'zed' } ) ).toBe( 'no-matches' );
		expect( agendaEmptyKind( { ...base, view: 'all', date: '2026-12-17', serviceId: 2 } ) ).toBe(
			'no-matches',
		);
		expect( agendaEmptyKind( { ...base, view: 'pending', pendingTotal: 3, search: 'x' } ) ).toBe(
			'no-matches',
		);
	} );
} );
