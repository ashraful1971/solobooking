// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import {
	dialogTitle,
	methodIcon,
	methodLabel,
	methodLongLabel,
	stateLabel,
	stateTone,
} from './state';

describe( 'payment state', () => {
	it( 'maps every state to a label, tone and title', () => {
		expect( stateLabel( 'completed' ) ).toBe( 'Paid' );
		expect( stateLabel( 'rejected' ) ).toBe( 'Failed' );
		expect( stateLabel( 'closed' ) ).toBe( 'Closed' );
		expect( stateTone( 'refunded' ) ).toBe( 'info' );
		expect( stateTone( 'pending' ) ).toBe( 'warning' );
		expect( stateTone( 'closed' ) ).toBe( 'neutral' );
		expect( dialogTitle( 'completed' ) ).toBe( 'Payment received' );
		expect( dialogTitle( 'pending' ) ).toBe( 'Awaiting payment' );
		expect( dialogTitle( 'closed' ) ).toBe( 'Payment closed' );
	} );

	it( 'names methods', () => {
		expect( methodLabel( 'stripe' ) ).toBe( 'Card' );
		expect( methodLongLabel( 'stripe' ) ).toBe( 'Card via Stripe' );
		expect( methodLongLabel( 'cash' ) ).toBe( 'Cash' );
		expect( methodIcon( 'cash' ) ).toBe( 'cash' );
	} );
} );
