// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { initialState, reducer, type FlowEvent, type FlowState } from './machine';
import type { ServiceOption, SlotRecord } from '../types';

const service = ( id: number, overrides: Partial< ServiceOption > = {} ): ServiceOption => ( {
	id,
	name: `Service ${ id }`,
	price: 10000,
	duration: 60,
	deposit_type: 'fixed',
	deposit_amount: 2000,
	...overrides,
} );

const slot: SlotRecord = {
	businessDate: '2026-12-16',
	startTime: '09:00:00-10:00:00',
	startMs: 1,
	endMs: 2,
};

const spec = {
	opensOnFirstService: false,
	available: [ 'stripe', 'cash' ] as const,
	zone: 'UTC',
	hour12: true,
};

const run = (
	events: FlowEvent[],
	state: FlowState = initialState( { ...spec, available: [ ...spec.available ] } ),
) => events.reduce( reducer, state );

const loaded = ( list = [ service( 1 ), service( 2 ) ] ) =>
	run( [ { type: 'SERVICES_LOADED', services: list } ] );

describe( 'loading services', () => {
	it( 'shows the menu for several services', () => {
		expect( loaded().step ).toBe( 'services' );
	} );

	it( 'auto-chooses a single service and has nothing to go back to', () => {
		const state = loaded( [ service( 7 ) ] );
		expect( state.step ).toBe( 'time' );
		expect( state.serviceId ).toBe( '7' );
		expect( reducer( state, { type: 'OPEN_SERVICES' } ) ).toBe( state );
	} );

	it( 'opens on the first service for Tempo', () => {
		const state = run(
			[ { type: 'SERVICES_LOADED', services: [ service( 1 ), service( 2 ) ] } ],
			initialState( { ...spec, available: [ 'cash' ], opensOnFirstService: true } ),
		);
		expect( state.step ).toBe( 'time' );
		expect( state.serviceId ).toBe( '1' );
	} );

	it( 'handles no services, failures and retries', () => {
		expect( loaded( [] ).step ).toBe( 'noServices' );
		const failed = run( [ { type: 'SERVICES_FAILED' } ] );
		expect( failed.step ).toBe( 'loadError' );
		expect( reducer( failed, { type: 'RETRY' } ).step ).toBe( 'loading' );
	} );
} );

describe( 'choosing', () => {
	it( 'clears the date and slot, keeps the fields and picks the first offered method', () => {
		const state = run(
			[
				{ type: 'CHOOSE_SERVICE', id: '1' },
				{ type: 'AVAILABILITY', dates: [ '2026-12-16' ] },
				{ type: 'PICK_SLOT', slot, date: '2026-12-16' },
				{ type: 'SET_FIELD', key: 'email', value: 'sam@example.com' },
				{ type: 'OPEN_SERVICES' },
				{ type: 'CHOOSE_SERVICE', id: '2' },
			],
			loaded(),
		);
		expect( state.step ).toBe( 'time' );
		expect( state.date ).toBeNull();
		expect( state.slot ).toBeNull();
		expect( state.fields.email ).toBe( 'sam@example.com' );
		expect( state.method ).toBe( 'stripe' );
	} );

	it( 'offers no method for a free service', () => {
		const state = run(
			[ { type: 'CHOOSE_SERVICE', id: '3' } ],
			loaded( [ service( 3, { price: 0 } ), service( 4 ) ] ),
		);
		expect( state.method ).toBe( '' );
	} );

	it( 'keeps an available date and replaces a gone one', () => {
		let state = run(
			[
				{ type: 'CHOOSE_SERVICE', id: '1' },
				{ type: 'AVAILABILITY', dates: [ 'a', 'b' ] },
			],
			loaded(),
		);
		expect( state.date ).toBe( 'a' );
		state = run(
			[
				{ type: 'PICK_DATE', date: 'b' },
				{ type: 'AVAILABILITY', dates: [ 'a', 'b' ] },
			],
			state,
		);
		expect( state.date ).toBe( 'b' );
		state = reducer( state, { type: 'AVAILABILITY', dates: [ 'c' ] } );
		expect( state.date ).toBe( 'c' );
		expect( reducer( state, { type: 'AVAILABILITY', dates: [] } ).date ).toBeNull();
	} );
} );

describe( 'details and submission', () => {
	const details = () =>
		run(
			[
				{ type: 'CHOOSE_SERVICE', id: '1' },
				{ type: 'AVAILABILITY', dates: [ '2026-12-16' ] },
				{ type: 'PICK_SLOT', slot, date: '2026-12-16' },
				{ type: 'SET_FIELD', key: 'name', value: 'Sam' },
				{ type: 'SET_METHOD', method: 'cash' },
			],
			loaded(),
		);

	it( 'keeps answers across a change of time and clears an answer error when it is edited', () => {
		const edited = run(
			[
				{ type: 'SET_ANSWER', id: 'carsize1', value: 'Small' },
				{ type: 'INVALID', errors: { 'answers.carsize1': 'x', 'answers.notes123': 'y' } },
				{ type: 'SET_ANSWER', id: 'notes123', value: 'Hi' },
			],
			details(),
		);
		expect( edited.errors ).toEqual( { 'answers.carsize1': 'x' } );
		const back = run(
			[ { type: 'OPEN_TIME' }, { type: 'PICK_SLOT', slot, date: '2026-12-16' } ],
			edited,
		);
		expect( back.answers ).toEqual( { carsize1: 'Small', notes123: 'Hi' } );
	} );

	it( 'clears a field error when it is edited', () => {
		const state = run(
			[
				{ type: 'INVALID', errors: { name: 'x', email: 'y' } },
				{ type: 'SET_FIELD', key: 'email', value: 'a@b.co' },
			],
			details(),
		);
		expect( state.errors ).toEqual( { name: 'x' } );
	} );

	it( 'returns to the time step on a conflict with fields, method and date kept', () => {
		const state = run( [ { type: 'SUBMIT' }, { type: 'CONFLICT' } ], details() );
		expect( state.step ).toBe( 'time' );
		expect( state.slot ).toBeNull();
		expect( state.date ).toBe( '2026-12-16' );
		expect( state.fields.name ).toBe( 'Sam' );
		expect( state.method ).toBe( 'cash' );
		expect( state.notice ).toContain( 'That time was just booked' );
		expect( state.submitting ).toBe( false );
	} );

	it( 'keeps the details step on rejection and failure', () => {
		expect(
			run( [ { type: 'SUBMIT' }, { type: 'REJECTED', message: 'Nope' } ], details() ).errors.form,
		).toBe( 'Nope' );
		const failed = run( [ { type: 'SUBMIT' }, { type: 'SUBMIT_FAILED' } ], details() );
		expect( failed.step ).toBe( 'details' );
		expect( failed.errors.form ).toContain( 'Please try again' );
	} );

	const result = ( overrides = {} ) => ( {
		booking_id: 5,
		client_secret: null,
		status: 'approved',
		manage_token: '5-x',
		start_utc: '',
		end_utc: '',
		...overrides,
	} );

	it( 'routes the booking result', () => {
		expect( run( [ { type: 'BOOKED', result: result() } ], details() ).step ).toBe( 'success' );
		expect(
			run(
				[ { type: 'BOOKED', result: result( { client_secret: 'pi', status: 'pending' } ) } ],
				details(),
			).step,
		).toBe( 'card' );
		expect(
			run( [ { type: 'BOOKED', result: result( { status: 'pending' } ) } ], details() ).step,
		).toBe( 'failed' );
	} );

	it( 'reconciles card payments', () => {
		const card = run(
			[ { type: 'BOOKED', result: result( { client_secret: 'pi', status: 'pending' } ) } ],
			details(),
		);
		expect( reducer( card, { type: 'PAY_FAILED', message: 'Declined' } ).payError ).toBe(
			'Declined',
		);
		const confirming = reducer( card, { type: 'PAID' } );
		expect( confirming.step ).toBe( 'confirming' );
		expect( reducer( confirming, { type: 'RECONCILED', status: 'approved' } ).step ).toBe(
			'success',
		);
		expect( reducer( confirming, { type: 'RECONCILED', status: 'pending' } ).step ).toBe(
			'processing',
		);
		expect( reducer( confirming, { type: 'RECONCILED', status: 'failed' } ).step ).toBe( 'failed' );
	} );

	it( 'restarts with services kept and the fields cleared', () => {
		const done = run( [ { type: 'BOOKED', result: result() } ], details() );
		const restarted = reducer( done, { type: 'RESTART' } );
		expect( restarted.step ).toBe( 'services' );
		expect( restarted.fields.name ).toBe( '' );
		expect( restarted.booking ).toBeNull();
		expect( restarted.services ).toHaveLength( 2 );
		const single = reducer(
			run( [ { type: 'BOOKED', result: result() } ], loaded( [ service( 9 ) ] ) ),
			{ type: 'RESTART' },
		);
		expect( single.step ).toBe( 'time' );
	} );
} );
