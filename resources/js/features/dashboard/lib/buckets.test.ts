// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { barHeights, bucketDays } from './buckets';
import { sparkline } from './sparkline';
import { buildStops, stopPosition } from './tour';
import { booking } from './fixtures';

const days = ( n: number ) =>
	Array.from( { length: n }, ( _, i ) => ( {
		date: `2026-12-${ String( i + 1 ).padStart( 2, '0' ) }`,
		bookings: 1,
		received: 100,
	} ) );

describe( 'charts', () => {
	it( 'keeps short periods day by day', () => {
		const buckets = bucketDays( days( 7 ) );
		expect( buckets ).toHaveLength( 7 );
		expect( buckets[ 0 ] ).toEqual( {
			start: '2026-12-01',
			end: '2026-12-01',
			bookings: 1,
			received: 100,
		} );
	} );

	it( 'groups long periods into eight buckets without losing totals', () => {
		const buckets = bucketDays( days( 30 ) );
		expect( buckets ).toHaveLength( 8 );
		expect( buckets.reduce( ( sum, b ) => sum + b.bookings, 0 ) ).toBe( 30 );
		expect( buckets.reduce( ( sum, b ) => sum + b.received, 0 ) ).toBe( 3000 );
	} );

	it( 'scales bars to the busiest bucket', () => {
		expect(
			barHeights( [
				{ start: 'a', end: 'a', bookings: 2, received: 0 },
				{ start: 'b', end: 'b', bookings: 4, received: 0 },
			] ),
		).toEqual( [ 50, 100 ] );
		expect( barHeights( [ { start: 'a', end: 'a', bookings: 0, received: 0 } ] ) ).toEqual( [ 0 ] );
	} );

	it( 'draws a flat sparkline for no money and a rising one otherwise', () => {
		const flat = sparkline( [ 0, 0, 0 ] );
		expect( flat.points.every( ( [ , y ] ) => y === 32 ) ).toBe( true );
		const rising = sparkline( [ 0, 50, 100 ] );
		expect( rising.points[ 2 ][ 1 ] ).toBe( 3 );
		expect( rising.area.endsWith( 'V36H0Z' ) ).toBe( true );
	} );
} );

describe( 'tour', () => {
	it( 'treats open gaps as stops between bookings', () => {
		const stops = buildStops( [
			booking( 2, '2026-12-16 13:00', '2026-12-16 14:00' ),
			booking( 1, '2026-12-16 09:00', '2026-12-16 10:00' ),
		] );
		expect( stops.map( s => [ s.start, s.end, Boolean( s.booking ) ] ) ).toEqual( [
			[ 540, 600, true ],
			[ 600, 780, false ],
			[ 780, 840, true ],
		] );
		expect( stopPosition( 1, 2 ) ).toBe( 50 );
		expect( stopPosition( 0, 0 ) ).toBe( 0 );
	} );
} );
