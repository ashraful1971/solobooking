// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import type { ScheduleBooking } from '@/types/api';
import {
	axisLabel,
	axisLabels,
	blockTip,
	blocksFor,
	timelineScale,
	weekOf,
	weekRange,
	weekTitle,
	weekTotal,
} from './timeline';

const booking = ( overrides: Partial< ScheduleBooking > = {} ): ScheduleBooking => ( {
	id: 1,
	name: 'Jordan Ellis',
	status: 'approved',
	service: 'Strategy session',
	start_local: '2026-12-14 09:30:00',
	end_local: '2026-12-14 10:30:00',
	duration_minutes: 60,
	buffer_minutes: 15,
	...overrides,
} );

const days = ( windows: [ string, string ][] ) => [ { date: '2026-12-14', windows } ];

describe( 'weekOf', () => {
	it( 'honours the WordPress week start', () => {
		expect( weekOf( '2026-12-17', 0 ) ).toBe( '2026-12-13' );
		expect( weekOf( '2026-12-17', 1 ) ).toBe( '2026-12-14' );
		expect( weekOf( '2026-12-13', 1 ) ).toBe( '2026-12-07' );
	} );
} );

describe( 'timelineScale', () => {
	it( 'covers 9 AM–5 PM at least', () => {
		expect( timelineScale( days( [] ), [] ) ).toEqual( { start: 540, end: 1020 } );
	} );
	it( 'widens to whole hours around windows and sessions', () => {
		const late = booking( { start_local: '2026-12-14 17:15:00', duration_minutes: 60 } );
		expect( timelineScale( days( [ [ '08:30', '17:00' ] ] ), [ late ] ) ).toEqual( {
			start: 480,
			end: 1140,
		} );
	} );
	it( 'caps the end at midnight', () => {
		const night = booking( { start_local: '2026-12-14 23:30:00', duration_minutes: 90 } );
		expect( timelineScale( days( [] ), [ night ] ).end ).toBe( 1440 );
	} );
	it( 'labels the axis start, middle and end', () => {
		const scale = { start: 540, end: 1140 };
		expect( axisLabels( scale ) ).toEqual( [ 540, 840, 1140 ] );
		expect( axisLabels( scale ).map( axisLabel ) ).toEqual( [ '9 AM', '2 PM', '7 PM' ] );
		expect( axisLabel( 810 ) ).toBe( '1:30 PM' );
	} );
} );

describe( 'blocksFor', () => {
	const scale = { start: 540, end: 1020 };
	it( 'places the session and its hatched buffer as percentages', () => {
		const [ session, buffer ] = blocksFor( [ booking() ], scale );
		expect( session ).toEqual( { id: 1, kind: 'approved', start: 6.25, width: 12.5 } );
		expect( buffer ).toEqual( { id: 1, kind: 'buffer', start: 18.75, width: 3.125 } );
	} );
	it( 'marks pending sessions and clips the buffer at the rail end', () => {
		const late = booking( {
			status: 'pending',
			start_local: '2026-12-14 16:00:00',
			buffer_minutes: 30,
		} );
		const blocks = blocksFor( [ late ], scale );
		expect( blocks ).toHaveLength( 1 );
		expect( blocks[ 0 ].kind ).toBe( 'pending' );
	} );
} );

describe( 'labels', () => {
	it( 'names the week relative to this one', () => {
		expect( weekTitle( '2026-12-13', '2026-12-13' ) ).toBe( 'This week' );
		expect( weekTitle( '2026-12-20', '2026-12-13' ) ).toBe( 'Next week' );
		expect( weekTitle( '2026-12-06', '2026-12-13' ) ).toBe( 'Last week' );
		expect( weekTitle( '2027-01-03', '2026-12-13' ) ).toBe( 'Your week' );
	} );
	it( 'totals bookings and time', () => {
		const twelve = Array.from( { length: 12 }, ( _, i ) =>
			booking( { id: i, duration_minutes: i < 9 ? 50 : 45 } ),
		);
		expect( weekTotal( twelve ) ).toBe( '12 bookings · 9h 45m' );
		expect( weekTotal( [ booking() ] ) ).toBe( '1 booking · 1h' );
	} );
	it( 'formats the range and block tips', () => {
		expect( weekRange( '2026-12-13' ).replace( /\s/g, ' ' ) ).toBe( 'Dec 13 – 19, 2026' );
		expect( blockTip( booking(), 'approved' ) ).toBe( '9:30 AM – 10:30 AM · Jordan Ellis' );
		expect( blockTip( booking(), 'buffer' ) ).toBe( '15 min buffer after Jordan Ellis' );
	} );
} );
