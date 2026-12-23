// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import type { Booking } from '@/types/api';

type Payment = NonNullable< Booking[ 'payment' ] >;
import {
	bookedLabel,
	cancelledLabel,
	canRecordCash,
	holdsTime,
	isUpcoming,
	paymentLabel,
	priceLabel,
	sessionMinutes,
} from './payment';

const pay = ( status: string, method = 'cash', amount = 3000 ) =>
	( { id: 1, amount, status, method } ) as unknown as Payment;

const booking = ( overrides: Partial< Booking > = {} ) =>
	( {
		id: 1,
		status: 'approved',
		amount: 12000,
		paid_amount: 0,
		balance_due: 0,
		currency: 'USD',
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
		const deposit = { payment: pay( 'completed' ), paid_amount: 3000, balance_due: 9000 };
		expect( paymentLabel( booking( deposit ) ) ).toBe( '$30 · Deposit paid' );
		expect( paymentLabel( booking( { ...deposit, balance_due: undefined } ) ) ).toBe(
			'$30 · Deposit paid',
		);
		expect( paymentLabel( booking( { ...deposit, status: 'cancelled', balance_due: 0 } ) ) ).toBe(
			'$30 · Deposit paid',
		);
		expect(
			paymentLabel( booking( { payment: pay( 'completed', 'card', 12000 ), paid_amount: 12000 } ) ),
		).toBe( '$120 · Paid' );
		expect( paymentLabel( booking( { payment: pay( 'pending' ) } ) ) ).toBe(
			'$30 · Deposit unpaid',
		);
		expect( paymentLabel( booking( { payment: pay( 'pending', 'cash', 12000 ) } ) ) ).toBe(
			'$120 · Unpaid',
		);
	} );
	it( 'counts the balance, also after a refund of the deposit', () => {
		const settled = { payment: pay( 'completed' ), balance_due: 0 };
		expect( paymentLabel( booking( { ...settled, paid_amount: 12000 } ) ) ).toBe( '$120 · Paid' );
		expect( paymentLabel( booking( { ...settled, paid_amount: 11000 } ) ) ).toBe( '$110 · Paid' );
		expect(
			paymentLabel( booking( { ...settled, payment: pay( 'refunded' ), paid_amount: 9000 } ) ),
		).toBe( '$90 · Paid' );
	} );
	it( 'uses the currency of the booking', () => {
		expect( paymentLabel( booking( { payment: pay( 'pending' ), currency: 'EUR' } ) ) ).toBe(
			'€30 · Deposit unpaid',
		);
	} );
	it( 'reports failures, refunds and uncollected payments', () => {
		expect( paymentLabel( booking( { payment: pay( 'rejected' ) } ) ) ).toBe( '$30 · Failed' );
		expect( paymentLabel( booking( { payment: pay( 'refunded' ) } ) ) ).toBe( '$30 · Refunded' );
		expect( paymentLabel( booking( { status: 'cancelled', payment: pay( 'pending' ) } ) ) ).toBe(
			'$30 · Not collected',
		);
	} );
} );

describe( 'when it was booked and cancelled', () => {
	it( 'names the day in the business timezone and who did it', () => {
		( window as unknown as { soloBooking: unknown } ).soloBooking = {
			business_tz: 'America/New_York',
		};
		const utc = '2026-12-03 03:00:00';
		expect( bookedLabel( { created_at: utc, source: 'form' } ) ).toBe(
			'Dec 2, 2026 · Booking form',
		);
		expect( bookedLabel( { created_at: utc, source: 'admin' } ) ).toBe(
			'Dec 2, 2026 · Added by you',
		);
		expect( bookedLabel( {} ) ).toBe( '' );
		expect( cancelledLabel( { cancelled_at: utc, cancelled_by: 'customer' } ) ).toBe(
			'Dec 2, 2026 · By the client',
		);
		expect( cancelledLabel( { cancelled_at: utc, cancelled_by: 'owner' } ) ).toBe(
			'Dec 2, 2026 · By you',
		);
		expect( cancelledLabel( { cancelled_at: null, cancelled_by: null } ) ).toBe( '' );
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
} );

describe( 'amounts and times', () => {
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
