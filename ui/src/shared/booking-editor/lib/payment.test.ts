// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import type { Booking } from '@/types/api';

type Payment = NonNullable< Booking[ 'payment' ] >;
import {
	canDeleteBooking,
	canRecordCash,
	holdsTime,
	isUpcoming,
	paymentLabel,
	priceLabel,
	remainingBalance,
	sessionMinutes,
} from './payment';

const pay = ( status: string, method = 'cash', amount = 3000 ) =>
	( { id: 1, amount, status, method } ) as unknown as Payment;

const booking = ( overrides: Partial< Booking > = {} ) =>
	( {
		id: 1,
		status: 'approved',
		amount: 12000,
		payment: null,
		start_local: '2026-12-17 10:00:00',
		end_local: '2026-12-17 11:00:00',
		start_utc: '2026-12-17 15:00:00',
		end_utc: '2026-12-17 16:00:00',
		...overrides,
	} ) as Booking;

describe( 'holdsTime', () => {
	it( 'is true only for approved and pending', () => {
		expect( holdsTime( { status: 'approved' } ) ).toBe( true );
		expect( holdsTime( { status: 'pending' } ) ).toBe( true );
		for ( const status of [ 'cancelled', 'rejected', 'expired' ] as const ) {
			expect( holdsTime( { status } ) ).toBe( false );
		}
	} );
} );

describe( 'paymentLabel', () => {
	it( 'names a free booking and one without a deposit', () => {
		expect( paymentLabel( booking( { amount: 0 } ) ) ).toBe( 'Free' );
		expect( paymentLabel( booking() ) ).toBe( 'No deposit required' );
	} );
	it( 'separates deposits from full payments', () => {
		expect( paymentLabel( booking( { payment: pay( 'completed' ) } ) ) ).toBe( 'Deposit paid' );
		expect( paymentLabel( booking( { payment: pay( 'completed', 'card', 12000 ) } ) ) ).toBe(
			'Paid',
		);
		expect( paymentLabel( booking( { payment: pay( 'pending' ) } ) ) ).toBe( 'Deposit unpaid' );
		expect( paymentLabel( booking( { payment: pay( 'pending', 'cash', 12000 ) } ) ) ).toBe(
			'Unpaid',
		);
	} );
	it( 'reports failures, refunds and uncollected payments', () => {
		expect( paymentLabel( booking( { payment: pay( 'rejected' ) } ) ) ).toBe( 'Failed' );
		expect( paymentLabel( booking( { payment: pay( 'refunded' ) } ) ) ).toBe( 'Refunded' );
		expect( paymentLabel( booking( { status: 'cancelled', payment: pay( 'pending' ) } ) ) ).toBe(
			'Not collected',
		);
	} );
} );

describe( 'actions', () => {
	it( 'records cash only for a pending cash payment on a booking that holds its time', () => {
		expect( canRecordCash( booking( { payment: pay( 'pending' ) } ) ) ).toBe( true );
		expect( canRecordCash( booking( { payment: pay( 'pending', 'card' ) } ) ) ).toBe( false );
		expect( canRecordCash( booking( { payment: pay( 'completed' ) } ) ) ).toBe( false );
		expect( canRecordCash( booking( { status: 'cancelled', payment: pay( 'pending' ) } ) ) ).toBe(
			false,
		);
	} );
	it( 'refuses to delete a booking with a completed payment', () => {
		expect( canDeleteBooking( booking() ) ).toBe( true );
		expect( canDeleteBooking( booking( { payment: pay( 'completed' ) } ) ) ).toBe( false );
	} );
} );

describe( 'amounts and times', () => {
	it( 'computes the remaining balance after a paid deposit', () => {
		expect( remainingBalance( booking( { payment: pay( 'completed' ) } ) ) ).toBe( 9000 );
		expect( remainingBalance( booking( { payment: pay( 'pending' ) } ) ) ).toBe( 0 );
		expect( remainingBalance( booking() ) ).toBe( 0 );
	} );
	it( 'labels a zero price as Free', () => {
		expect( priceLabel( 0 ) ).toBe( 'Free' );
	} );
	it( 'measures the session from UTC instants across a DST change', () => {
		expect( sessionMinutes( booking() ) ).toBe( 60 );
		expect(
			sessionMinutes(
				booking( {
					start_local: '2026-11-01 01:30:00',
					end_local: '2026-11-01 01:30:00',
					start_utc: '2026-11-01 05:30:00',
					end_utc: '2026-11-01 06:30:00',
				} ),
			),
		).toBe( 60 );
	} );
	it( 'is upcoming until the session ends', () => {
		const end = Date.parse( '2026-12-17T16:00:00Z' );
		expect( isUpcoming( booking(), end - 1 ) ).toBe( true );
		expect( isUpcoming( booking(), end ) ).toBe( false );
	} );
} );
