// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { initialList, reduceList, type ListState } from './screenState';

const context = { today: '2026-12-16', startOfWeek: 1 };
const start = initialList( context );
const run = ( state: ListState, ...actions: Parameters< typeof reduceList >[ 1 ][] ) =>
	actions.reduce( ( current, action ) => reduceList( current, action, context ), state );

describe( 'reduceList', () => {
	it( 'starts on Upcoming in this week', () => {
		expect( start ).toMatchObject( { view: 'upcoming', page: 1, date: null, week: '2026-12-14' } );
	} );
	it( 'keeps search and service across tabs but clears date and status', () => {
		const state = run(
			start,
			{ type: 'search', search: 'lee' },
			{ type: 'service', serviceId: 2 },
			{ type: 'date', date: '2026-12-18' },
			{ type: 'page', page: 2 },
			{ type: 'tab', view: 'past' },
		);
		expect( state ).toMatchObject( {
			view: 'past',
			search: 'lee',
			serviceId: 2,
			date: null,
			status: '',
			page: 1,
		} );
	} );
	it( 'switches to All for a status or a date', () => {
		expect( run( start, { type: 'status', status: 'cancelled' } ).view ).toBe( 'all' );
		expect( run( start, { type: 'date', date: '2027-02-10' } ) ).toMatchObject( {
			view: 'all',
			week: '2027-02-08',
		} );
	} );
	it( 'toggles a selected day back to Upcoming', () => {
		const day = run( start, { type: 'day', date: '2026-12-17' } );
		expect( day ).toMatchObject( { view: 'all', date: '2026-12-17' } );
		expect( run( day, { type: 'day', date: '2026-12-17' } ) ).toEqual( start );
	} );
	it( 'moves weeks without touching the agenda', () => {
		const next = run( start, { type: 'week', step: 1 } );
		expect( next ).toEqual( { ...start, week: '2026-12-21' } );
		expect( run( next, { type: 'today' } ) ).toMatchObject( {
			date: '2026-12-16',
			week: '2026-12-14',
		} );
	} );
	it( 'removes single filters and resets everything', () => {
		const filtered = run(
			start,
			{ type: 'service', serviceId: 2 },
			{ type: 'status', status: 'pending' },
		);
		expect( run( filtered, { type: 'remove', key: 'service' } ).serviceId ).toBeNull();
		expect( run( filtered, { type: 'remove', key: 'status' } ).status ).toBe( '' );
		expect( run( filtered, { type: 'reset' } ) ).toEqual( start );
	} );
	it( 'lands a saved booking on its view and week', () => {
		expect( run( start, { type: 'saved', view: 'upcoming', date: '2027-01-06' } ) ).toMatchObject( {
			view: 'upcoming',
			week: '2027-01-04',
			page: 1,
		} );
	} );
} );
