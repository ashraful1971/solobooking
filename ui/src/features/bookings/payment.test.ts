// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { canDeleteBooking, canMarkPaid, paymentDisplay, slotStart } from './payment';
import { validateNewBooking } from './validation';

const payment = ( status: 'pending' | 'completed' | 'rejected' | 'refunded' ) => ( {
	id: 1,
	method: 'cash',
	status,
	amount: 5000,
} );

describe( 'paymentDisplay', () => {
	it( 'maps payment status to a label and tone', () => {
		expect( paymentDisplay( payment( 'completed' ) ) ).toEqual( { label: 'Paid', tone: 'paid' } );
		expect( paymentDisplay( payment( 'pending' ) ) ).toEqual( { label: 'Unpaid', tone: 'unpaid' } );
		expect( paymentDisplay( null ).tone ).toBe( 'neutral' );
	} );

	it( 'says when only the deposit is paid or due', () => {
		expect( paymentDisplay( payment( 'completed' ), 5000 ).label ).toBe( 'Paid' );
		expect( paymentDisplay( payment( 'completed' ), 8000 ) ).toEqual( {
			label: 'Deposit paid',
			tone: 'paid',
		} );
		expect( paymentDisplay( payment( 'pending' ), 8000 ) ).toEqual( {
			label: 'Deposit unpaid',
			tone: 'unpaid',
		} );
	} );
} );

describe( 'canMarkPaid', () => {
	it( 'only offers it for a pending payment on a live booking', () => {
		expect( canMarkPaid( { status: 'approved', payment: payment( 'pending' ) } ) ).toBe( true );
		expect( canMarkPaid( { status: 'approved', payment: payment( 'completed' ) } ) ).toBe( false );
		expect( canMarkPaid( { status: 'cancelled', payment: payment( 'pending' ) } ) ).toBe( false );
		expect( canMarkPaid( { status: 'approved', payment: null } ) ).toBe( false );
	} );
} );

describe( 'slotStart', () => {
	it( 'keeps only the start of a slot range', () => {
		expect( slotStart( '09:00-10:00' ) ).toBe( '09:00' );
		expect( slotStart( '09:00' ) ).toBe( '09:00' );
	} );
} );

describe( 'validateNewBooking', () => {
	it( 'flags every missing field', () => {
		expect( Object.keys( validateNewBooking( {} ) ).sort() ).toEqual( [
			'booking_type_id',
			'email',
			'name',
			'phone',
			'start_time',
		] );
	} );

	it( 'accepts a complete booking', () => {
		expect(
			validateNewBooking( {
				booking_type_id: 1,
				name: 'Ann',
				email: 'ann@example.com',
				phone: '555',
				date: '2026-12-20',
				start_time: '09:00-10:00',
			} ),
		).toEqual( {} );
	} );
} );

describe( 'canDeleteBooking', () => {
	it( 'blocks deleting a booking with a completed payment only', () => {
		expect( canDeleteBooking( { payment: payment( 'completed' ) } ) ).toBe( false );
		expect( canDeleteBooking( { payment: payment( 'pending' ) } ) ).toBe( true );
		expect( canDeleteBooking( { payment: null } ) ).toBe( true );
	} );
} );
