// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import {
	clampPage,
	exportParams,
	initialFilters,
	isFiltered,
	listParams,
	reduceFilters,
	type FilterState,
} from './filters';

const bucket = { start: '2026-12-01', end: '2026-12-02' };
const busy = (): FilterState => ( {
	...initialFilters(),
	tab: 'refunded',
	method: 'stripe',
	bucket,
	search: 'ana',
	sort: 'client',
	direction: 'asc',
	page: 3,
} );

describe( 'reduceFilters', () => {
	it( 'resets everything but the sort when the period changes', () => {
		const next = reduceFilters( busy(), { type: 'period', period: { key: 'all' } } );
		expect( next ).toEqual( {
			...initialFilters( { key: 'all' } ),
			sort: 'client',
			direction: 'asc',
		} );
	} );

	it( 'clears bucket and method on a tab and goes to page 1', () => {
		expect( reduceFilters( busy(), { type: 'tab', tab: 'pending' } ) ).toMatchObject( {
			tab: 'pending',
			method: '',
			bucket: null,
			search: 'ana',
			page: 1,
		} );
	} );

	it( 'keeps filters when searching and goes to page 1', () => {
		expect( reduceFilters( busy(), { type: 'search', search: 'x' } ) ).toMatchObject( {
			search: 'x',
			tab: 'refunded',
			page: 1,
		} );
	} );

	it( 'toggles a method on the Paid tab and back to All', () => {
		const on = reduceFilters( busy(), { type: 'method', method: 'cash' } );
		expect( on ).toMatchObject( {
			method: 'cash',
			tab: 'completed',
			bucket: null,
			search: '',
			page: 1,
		} );
		expect( reduceFilters( on, { type: 'method', method: 'cash' } ) ).toMatchObject( {
			method: '',
			tab: 'all',
		} );
	} );

	it( 'toggles a bar on the Paid tab and back to All', () => {
		const on = reduceFilters( initialFilters(), { type: 'bucket', bucket } );
		expect( on ).toMatchObject( { bucket, tab: 'completed', method: '' } );
		expect( reduceFilters( on, { type: 'bucket', bucket: { ...bucket } } ) ).toMatchObject( {
			bucket: null,
			tab: 'all',
		} );
		expect(
			reduceFilters( on, { type: 'bucket', bucket: { start: '2026-12-03', end: '2026-12-04' } } )
				.bucket,
		).toEqual( { start: '2026-12-03', end: '2026-12-04' } );
	} );

	it( 'clears one chip to the All tab', () => {
		expect( reduceFilters( busy(), { type: 'clear', key: 'method' } ) ).toMatchObject( {
			method: '',
			bucket,
			tab: 'all',
			page: 1,
		} );
		expect( reduceFilters( busy(), { type: 'clear', key: 'bucket' } ) ).toMatchObject( {
			method: 'stripe',
			bucket: null,
		} );
	} );

	it( 'flips the same sort and starts a new one in its natural order', () => {
		const start = initialFilters();
		expect( reduceFilters( start, { type: 'sort', sort: 'date' } ) ).toMatchObject( {
			direction: 'asc',
		} );
		expect( reduceFilters( start, { type: 'sort', sort: 'amount' } ) ).toMatchObject( {
			sort: 'amount',
			direction: 'desc',
		} );
		expect( reduceFilters( start, { type: 'sort', sort: 'client' } ) ).toMatchObject( {
			sort: 'client',
			direction: 'asc',
		} );
		expect( reduceFilters( busy(), { type: 'sort', sort: 'status' } ).page ).toBe( 1 );
	} );

	it( 'lists every pending cash payment from Cash to collect', () => {
		expect( reduceFilters( busy(), { type: 'cashList' } ) ).toMatchObject( {
			tab: 'pending',
			method: 'cash',
			bucket: null,
			search: '',
			page: 1,
		} );
	} );

	it( 'resets the filters but keeps the period', () => {
		const custom = {
			...busy(),
			period: { key: 'custom' as const, from: '2026-01-01', to: '2026-01-31' },
		};
		expect( reduceFilters( custom, { type: 'reset' } ) ).toMatchObject( {
			period: custom.period,
			tab: 'all',
			search: '',
		} );
	} );

	it( 'never goes below page 1', () => {
		expect( reduceFilters( initialFilters(), { type: 'page', page: 0 } ).page ).toBe( 1 );
	} );
} );

describe( 'params', () => {
	it( 'builds the list query', () => {
		expect( listParams( initialFilters(), '' ) ).toEqual( {
			period: 'last_30_days',
			sort: 'date',
			direction: 'desc',
			page: '1',
			per_page: '7',
		} );
	} );

	it( 'replaces the period with the bar range and adds the filters', () => {
		expect( exportParams( busy(), 'ana' ) ).toEqual( {
			from: '2026-12-01',
			to: '2026-12-02',
			status: 'refunded',
			method: 'stripe',
			search: 'ana',
			sort: 'client',
			direction: 'asc',
		} );
	} );

	it( 'sends custom dates', () => {
		const state = reduceFilters( initialFilters(), {
			type: 'period',
			period: { key: 'custom', from: '2026-01-01', to: '2026-02-01' },
		} );
		expect( exportParams( state, '' ) ).toMatchObject( { from: '2026-01-01', to: '2026-02-01' } );
	} );

	it( 'knows when anything narrows the list', () => {
		expect( isFiltered( initialFilters(), '' ) ).toBe( false );
		expect( isFiltered( initialFilters(), 'a' ) ).toBe( true );
		expect( isFiltered( busy(), '' ) ).toBe( true );
	} );
} );

describe( 'clampPage', () => {
	it( 'steps back only when a later page came back empty', () => {
		expect( clampPage( 3, 0, 8 ) ).toBe( 2 );
		expect( clampPage( 3, 0, 0 ) ).toBe( 1 );
		expect( clampPage( 2, 1, 8 ) ).toBeNull();
		expect( clampPage( 1, 0, 0 ) ).toBeNull();
	} );
} );
