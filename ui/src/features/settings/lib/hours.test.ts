// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import {
	addRange,
	copyHours,
	emptyWeek,
	scheduleError,
	timeOptions,
	weekdayPreset,
	weeklyTotal,
	type DayKey,
} from './hours';

const ORDER: DayKey[] = [
	'monday',
	'tuesday',
	'wednesday',
	'thursday',
	'friday',
	'saturday',
	'sunday',
];

describe( 'weekly hours', () => {
	it( 'reports an end before its start, naming the day', () => {
		const week = { ...emptyWeek(), tuesday: [ [ 600, 540 ] ] as [ number, number ][] };
		expect( scheduleError( week, ORDER ) ).toEqual( {
			day: 'tuesday',
			index: 0,
			edge: 'end',
			message: 'Choose an end time after the start time on Tuesday.',
		} );
	} );

	it( 'reports an overlap on the later range', () => {
		const week = {
			...emptyWeek(),
			monday: [
				[ 720, 900 ],
				[ 540, 780 ],
			] as [ number, number ][],
		};
		expect( scheduleError( week, ORDER ) ).toMatchObject( {
			day: 'monday',
			index: 0,
			edge: 'start',
			message: 'The hours on Monday overlap. Choose a later start or an earlier end.',
		} );
	} );

	it( 'returns the first problem in display order', () => {
		const week = {
			...emptyWeek(),
			sunday: [ [ 600, 540 ] ] as [ number, number ][],
			friday: [
				[ 540, 600 ],
				[ 560, 700 ],
			] as [ number, number ][],
		};
		expect( scheduleError( week, ORDER )?.day ).toBe( 'friday' );
		expect( scheduleError( weekdayPreset(), ORDER ) ).toBeNull();
	} );

	it( 'adds an hour after the latest end, else in the first gap, else nothing', () => {
		expect( addRange( [ [ 540, 1020 ] ] ) ).toEqual( [
			[ 540, 1020 ],
			[ 1080, 1140 ],
		] );
		expect( addRange( [ [ 540, 1410 ] ] ) ).toEqual( [
			[ 540, 1410 ],
			[ 0, 60 ],
		] );
		expect( addRange( [ [ 30, 1440 ] ] ) ).toEqual( [
			[ 30, 1440 ],
			[ 0, 30 ],
		] );
		expect( addRange( [ [ 0, 1440 ] ] ) ).toBeNull();
	} );

	it( 'copies hours as independent ranges', () => {
		const week = { ...emptyWeek(), monday: [ [ 540, 1020 ] ] as [ number, number ][] };
		const copied = copyHours( week, 'monday', [ 'tuesday', 'wednesday' ] );
		expect( copied.tuesday ).toEqual( [ [ 540, 1020 ] ] );
		expect( copied.tuesday ).not.toBe( copied.monday );
		expect( copied.tuesday[ 0 ] ).not.toBe( copied.monday[ 0 ] );
	} );

	it( 'totals the week', () => {
		expect( weeklyTotal( weekdayPreset() ) ).toBe( 5 * 8 * 60 );
	} );

	it( 'lists 15-minute times with Midnight for ends and keeps off-grid values', () => {
		expect( timeOptions( false ).slice( 0, 2 ) ).toEqual( [ 0, 15 ] );
		expect( timeOptions( false ).at( -1 ) ).toBe( 1425 );
		expect( timeOptions( true ).at( -1 ) ).toBe( 1440 );
		expect( timeOptions( true, 1430 ) ).toContain( 1430 );
		expect( timeOptions( true, undefined, 1425 ).at( -1 ) ).toBe( 1425 );
	} );
} );
