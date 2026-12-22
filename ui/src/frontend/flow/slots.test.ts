// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import {
	dayPeriod,
	groupByLocalDate,
	localDate,
	monthWindow,
	monthsInWindow,
	nextDaySuggestion,
	remapDate,
	toRecords,
	weekWindow,
} from './slots';

describe( 'toRecords', () => {
	it( 'turns business-local ranges into instants, with a midnight end on the next day', () => {
		const records = toRecords(
			{ '2026-12-31': [ '23:00:00-00:00:00', '09:00:00-10:00:00' ] },
			'America/New_York',
		);
		expect( records.map( r => r.startTime ) ).toEqual( [
			'09:00:00-10:00:00',
			'23:00:00-00:00:00',
		] );
		expect( new Date( records[ 1 ].startMs ).toISOString() ).toBe( '2027-01-01T04:00:00.000Z' );
		expect( new Date( records[ 1 ].endMs ).toISOString() ).toBe( '2027-01-01T05:00:00.000Z' );
		expect( records[ 1 ].businessDate ).toBe( '2026-12-31' );
	} );

	it( 'handles the spring-forward and fall-back days', () => {
		const spring = toRecords( { '2026-03-08': [ '09:00:00-10:00:00' ] }, 'America/New_York' );
		expect( new Date( spring[ 0 ].startMs ).toISOString() ).toBe( '2026-03-08T13:00:00.000Z' );
		const fall = toRecords( { '2026-11-01': [ '09:00:00-10:00:00' ] }, 'America/New_York' );
		expect( new Date( fall[ 0 ].startMs ).toISOString() ).toBe( '2026-11-01T14:00:00.000Z' );
	} );
} );

describe( 'groupByLocalDate', () => {
	const records = toRecords(
		{ '2026-12-16': [ '20:00:00-21:00:00', '09:00:00-10:00:00' ] },
		'America/New_York',
	);

	it( 'groups by the business date in the business zone', () => {
		expect( [ ...groupByLocalDate( records, 'America/New_York' ).keys() ] ).toEqual( [
			'2026-12-16',
		] );
	} );

	it( 'shifts late times to the next day in Tokyo', () => {
		const map = groupByLocalDate( records, 'Asia/Tokyo' );
		expect( [ ...map.keys() ] ).toEqual( [ '2026-12-16', '2026-12-17' ] );
		expect( map.get( '2026-12-17' )?.[ 0 ].startTime ).toBe( '20:00:00-21:00:00' );
	} );

	it( 'remaps the selected date after a zone change', () => {
		const tokyo = groupByLocalDate( records, 'Asia/Tokyo' );
		expect( remapDate( records[ 1 ], tokyo, 'Asia/Tokyo' ) ).toBe( '2026-12-17' );
		expect( remapDate( undefined, tokyo, 'Asia/Tokyo' ) ).toBe( '2026-12-16' );
	} );
} );

describe( 'windows', () => {
	it( 'lists the business months of the booking window', () => {
		expect( monthsInWindow( '2026-12-22', 0 ).map( m => m.key ) ).toEqual( [ '2026-12' ] );
		expect( monthsInWindow( '2026-12-22', 30 ).map( m => m.key ) ).toEqual( [
			'2026-12',
			'2027-01',
		] );
		expect( monthsInWindow( '2026-12-22', 365 ) ).toHaveLength( 13 );
	} );

	it( 'pads the month grid to the week start and finds the neighbouring dates', () => {
		const keys = [ '2026-11-30', '2026-12-03', '2027-01-04' ];
		const sunday = monthWindow( '2026-12-03', keys, 0 );
		expect( sunday.leading ).toBe( 2 );
		expect( sunday.days ).toHaveLength( 31 );
		expect( sunday.earlier ).toBe( '2026-11-30' );
		expect( sunday.later ).toBe( '2027-01-04' );
		expect( monthWindow( '2026-12-03', keys, 1 ).leading ).toBe( 1 );
	} );

	it( 'chunks the week strip from the first available date', () => {
		const keys = [ '2026-12-22', '2026-12-24', '2026-12-30', '2027-01-12' ];
		const week = weekWindow( '2026-12-24', keys );
		expect( week.days[ 0 ] ).toBe( '2026-12-22' );
		expect( week.days[ 6 ] ).toBe( '2026-12-28' );
		expect( week.earlier ).toBeUndefined();
		expect( week.later ).toBe( '2026-12-30' );
		expect( weekWindow( '2026-12-30', keys ).days[ 0 ] ).toBe( '2026-12-29' );
	} );
} );

describe( 'suggestions and periods', () => {
	it( 'suggests the next date when fewer than 4 times remain', () => {
		const map = groupByLocalDate(
			toRecords(
				{
					'2026-12-16': [ '09:00:00-10:00:00' ],
					'2026-12-17': [
						'09:00:00-10:00:00',
						'10:00:00-11:00:00',
						'11:00:00-12:00:00',
						'12:00:00-13:00:00',
						'13:00:00-14:00:00',
					],
				},
				'UTC',
			),
			'UTC',
		);
		const suggestion = nextDaySuggestion( map, '2026-12-16' );
		expect( suggestion?.date ).toBe( '2026-12-17' );
		expect( suggestion?.records ).toHaveLength( 4 );
		expect( nextDaySuggestion( map, '2026-12-17' ) ).toBeNull();
	} );

	it( 'labels day periods in the display zone', () => {
		const at = Date.parse( '2026-12-16T15:00:00Z' );
		expect( dayPeriod( at, 'UTC' ) ).toBe( 'afternoon' );
		expect( dayPeriod( at, 'America/New_York' ) ).toBe( 'morning' );
		expect( dayPeriod( Date.parse( '2026-12-16T09:30:00Z' ), 'Asia/Tokyo' ) ).toBe( 'evening' );
		expect( localDate( at, 'Asia/Tokyo' ) ).toBe( '2026-12-17' );
	} );
} );
