// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it, jest } from '@jest/globals';
import { ApiError } from '@/lib/api';
import {
	draftReducer,
	EMPTY_DRAFT,
	type Draft,
	type DraftAction,
	type PendingException,
} from './draft';
import { saveDraft, type SaveApi } from './save';
import { fromServer } from './values';

const saved = fromServer( { bio: 'Hello' } );
const entry = ( tempId: string, date: string, start = 0, end = 1440 ): PendingException => ( {
	tempId,
	type: 'block',
	date,
	start,
	end,
	title: tempId === 'a' ? 'Winter break' : '',
} );

const makeApi = ( overrides: Partial< SaveApi > = {} ) => {
	const calls: string[] = [];
	const api: SaveApi = {
		saveOptions: jest.fn( async ( payload: Record< string, string > ) => {
			calls.push( `options ${ Object.keys( payload ).join( ',' ) }` );
		} ),
		createException: jest.fn( async ( payload: Record< string, string > ) => {
			calls.push( `create ${ payload.date }` );
		} ),
		deleteException: jest.fn( async ( id: number ) => {
			calls.push( `delete ${ id }` );
		} ),
		...overrides,
	};
	return { api, calls };
};

const run = async ( draft: Draft, api: SaveApi ) => {
	let state = draft;
	const report = ( action: DraftAction ) => {
		state = draftReducer( state, action );
	};
	const outcome = await saveDraft( draft, saved, api, report );
	return { outcome, state };
};

const withDates = ( ...entries: PendingException[] ) =>
	entries.reduce(
		( draft, item ) => draftReducer( draft, { type: 'stageCreate', entry: item } ),
		EMPTY_DRAFT,
	);

describe( 'saveDraft', () => {
	it( 'saves changed options only', async () => {
		const { api, calls } = makeApi();
		const draft = draftReducer( EMPTY_DRAFT, { type: 'set', key: 'bio', value: 'Hi', saved } );
		const { outcome, state } = await run( draft, api );
		expect( calls ).toEqual( [ 'options bio' ] );
		expect( outcome.kind ).toBe( 'saved' );
		expect( state.values ).toEqual( {} );
	} );

	it( 'saves dates in date order without an options request', async () => {
		const { api, calls } = makeApi();
		let draft = withDates( entry( 'b', '2026-12-31' ), entry( 'a', '2026-12-24', 540, 720 ) );
		draft = draftReducer( draft, { type: 'stageDelete', id: 9 } );
		const { outcome, state } = await run( draft, api );
		expect( calls ).toEqual( [ 'create 2026-12-24', 'create 2026-12-31', 'delete 9' ] );
		expect( ( api.createException as jest.Mock ).mock.calls[ 0 ][ 0 ] ).toEqual( {
			type: 'block',
			date: '2026-12-24',
			title: 'Winter break',
			start_time: '09:00:00',
			end_time: '12:00:00',
		} );
		expect( ( api.createException as jest.Mock ).mock.calls[ 1 ][ 0 ] ).toEqual( {
			type: 'block',
			date: '2026-12-31',
		} );
		expect( outcome.kind ).toBe( 'saved' );
		expect( state ).toEqual( EMPTY_DRAFT );
	} );

	it( 'sends no dates when the options request fails', async () => {
		const { api, calls } = makeApi( {
			saveOptions: async () => {
				throw new Error( 'Network down' );
			},
		} );
		const draft = draftReducer( withDates( entry( 'a', '2026-12-24' ) ), {
			type: 'set',
			key: 'bio',
			value: 'Hi',
			saved,
		} );
		const { outcome, state } = await run( draft, api );
		expect( calls ).toEqual( [] );
		expect( outcome ).toEqual( { kind: 'failed', message: 'Network down' } );
		expect( state ).toEqual( draft );
	} );

	it( 'never resends a date that was saved before a failure', async () => {
		let fail = true;
		const { api, calls } = makeApi( {
			createException: async ( payload: Record< string, string > ) => {
				if ( payload.date === '2026-12-31' && fail ) {
					fail = false;
					throw new Error( 'Timeout' );
				}
				calls.push( `create ${ payload.date }` );
			},
		} );
		const first = await run(
			withDates( entry( 'a', '2026-12-24' ), entry( 'b', '2026-12-31' ) ),
			api,
		);
		expect( first.outcome ).toEqual( { kind: 'partial', remaining: 1, message: 'Timeout' } );
		expect( first.state.creates.map( item => item.tempId ) ).toEqual( [ 'b' ] );

		const retry = await run( first.state, api );
		expect( retry.outcome.kind ).toBe( 'saved' );
		expect( calls ).toEqual( [ 'create 2026-12-24', 'create 2026-12-31' ] );
	} );

	it( 'reports server field errors and stops', async () => {
		const { api } = makeApi( {
			saveOptions: async () => {
				throw new ApiError( 'Bad link', 422, undefined, { redirect_url: 'Bad link' } );
			},
		} );
		const draft = draftReducer( EMPTY_DRAFT, {
			type: 'set',
			key: 'redirect_url',
			value: 'https://x.test',
			saved,
		} );
		const { outcome, state } = await run( draft, api );
		expect( outcome ).toEqual( { kind: 'invalid', errors: { redirect_url: 'Bad link' } } );
		expect( state.errors ).toEqual( { redirect_url: 'Bad link' } );
		expect( state.values.redirect_url ).toBe( 'https://x.test' );
	} );

	it( 'keeps a rejected date with its error and continues', async () => {
		const { api, calls } = makeApi( {
			createException: async ( payload: Record< string, string > ) => {
				if ( payload.date === '2026-12-24' ) {
					throw new ApiError( 'Invalid time range.', 422 );
				}
				calls.push( `create ${ payload.date }` );
			},
		} );
		const { outcome, state } = await run(
			withDates( entry( 'a', '2026-12-24' ), entry( 'b', '2026-12-31' ) ),
			api,
		);
		expect( calls ).toEqual( [ 'create 2026-12-31' ] );
		expect( outcome ).toEqual( { kind: 'partial', remaining: 1, message: 'Invalid time range.' } );
		expect( state.errors ).toEqual( { 'exception:a': 'Invalid time range.' } );
	} );

	it( 'treats a date that is already gone as removed', async () => {
		const { api } = makeApi( {
			deleteException: async () => {
				throw new ApiError( 'Not found', 404 );
			},
		} );
		const { outcome, state } = await run(
			draftReducer( EMPTY_DRAFT, { type: 'stageDelete', id: 5 } ),
			api,
		);
		expect( outcome.kind ).toBe( 'saved' );
		expect( state.deletes ).toEqual( [] );
	} );

	it( 'calls a first failed date failed when nothing was stored', async () => {
		const { api } = makeApi( {
			createException: async () => {
				throw new Error( 'Offline' );
			},
		} );
		const { outcome } = await run( withDates( entry( 'a', '2026-12-24' ) ), api );
		expect( outcome ).toEqual( { kind: 'failed', message: 'Offline' } );
	} );
} );
