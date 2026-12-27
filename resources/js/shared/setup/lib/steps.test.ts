// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { paymentStatusText, progressText, STEP_ROUTES, stepCopy, warningText } from './steps';
import type { SetupStatus } from '../types';

const setup = ( overrides: Partial< SetupStatus > = {} ): SetupStatus => ( {
	has_service: false,
	has_availability: false,
	has_booking_page: false,
	has_bookings: false,
	payments_ready: false,
	payments_blocked: false,
	accepts_cash: true,
	booking_page: null,
	profile: { business_name: '', owner_name: 'Maya Bennett' },
	hours: { weekdays: 0, timezone: 'America/New_York' },
	services: { total_count: 0, active_count: 0, preview: [] },
	...overrides,
} );

describe( 'stepCopy', () => {
	it( 'summarises done service and hours steps', () => {
		const status = setup( {
			has_service: true,
			has_availability: true,
			hours: { weekdays: 5, timezone: 'America/New_York' },
			services: {
				total_count: 2,
				active_count: 2,
				preview: [ { id: 1, name: 'Strategy', duration: 60, price: 0 } ],
			},
		} );
		expect( stepCopy( 'service', status ).description ).toBe( '2 active · Strategy and more' );
		expect( stepCopy( 'hours', status ).description ).toBe( '5 days a week · America/New York' );
		expect(
			stepCopy(
				'hours',
				setup( { has_availability: true, hours: { weekdays: 1, timezone: 'UTC' } } ),
			).description,
		).toBe( '1 day a week · UTC' );
	} );

	it( 'offers View services when services exist but none is active', () => {
		const status = setup( { services: { total_count: 2, active_count: 0, preview: [] } } );
		expect( stepCopy( 'service', status ).action ).toBe( 'View services' );
		expect( stepCopy( 'service', setup() ).action ).toBe( 'Add service' );
	} );

	it( 'routes guided steps with their return param', () => {
		expect( STEP_ROUTES ).toEqual( {
			service: '/booking_types?step=service',
			hours: '/settings?tab=availability&step=hours',
			payments: '/settings?tab=payments&step=payments',
		} );
	} );
} );

describe( 'status text', () => {
	it( 'reports progress with a plural total', () => {
		expect( progressText( 1, 3 ) ).toBe( '1 of 3 steps complete' );
	} );

	it( 'describes the payment footer', () => {
		expect( paymentStatusText( setup( { payments_ready: true } ) ).text ).toBe(
			'Card payments enabled',
		);
		expect( paymentStatusText( setup() ).text ).toBe( 'Cash payments enabled' );
		expect( paymentStatusText( setup( { accepts_cash: false } ) ).text ).toBe(
			'Only free bookings are available',
		);
	} );

	it( 'words the warning by missing step', () => {
		expect( warningText( 'hours' ) ).toBe( 'Set your booking hours so clients can book online.' );
	} );
} );
