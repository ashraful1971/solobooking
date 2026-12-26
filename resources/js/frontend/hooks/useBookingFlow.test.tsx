// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { createVisitorQueryClient } from '../api/queries';
import type { VisitorConfig } from '../config';
import { useBookingFlow, type BookingFlow } from './useBookingFlow';

jest.mock( '../api/client', () => ( {
	RequestError: class extends Error {},
	refreshNonce: jest.fn( () => Promise.resolve() ),
	getServices: jest.fn(),
	getSlotMonth: jest.fn(),
	submitBooking: jest.fn(),
	getManaged: jest.fn(),
	syncPayment: jest.fn(),
	abandonPayment: jest.fn(),
	cancelManaged: jest.fn(),
} ) );

// eslint-disable-next-line @typescript-eslint/no-var-requires
const client = require( '../api/client' ) as Record<
	string,
	jest.Mock< ( ...args: unknown[] ) => Promise< unknown > >
>;

( globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean } ).IS_REACT_ACT_ENVIRONMENT = true;

const config: VisitorConfig = {
	design: 'coast',
	businessTz: 'UTC',
	businessName: 'Studio',
	businessEmail: 'hi@studio.test',
	ownerName: 'Maya',
	bio: '',
	maxAdvance: 30,
	weekStart: 1,
	styleUrl: '',
	successMessage: '',
	redirectUrl: '',
	methods: [ 'stripe', 'cash' ],
	stripeKey: 'pk_test',
	locale: 'en-US',
};

const tomorrow = new Date( Date.now() + 86400000 ).toISOString().slice( 0, 10 );

async function until( check: () => boolean ) {
	for ( let i = 0; i < 50 && ! check(); i++ ) {
		await act( async () => {
			await new Promise( resolve => setTimeout( resolve, 5 ) );
		} );
	}
	expect( check() ).toBe( true );
}

async function mountForm( overrides: Partial< VisitorConfig > = {}, navigate = jest.fn() ) {
	const holder: { flow?: BookingFlow } = {};
	function Probe() {
		holder.flow = useBookingFlow( {
			config: { ...config, ...overrides },
			opensOnFirstService: false,
			zone: 'UTC',
			hour12: true,
			sleep: () => Promise.resolve(),
			navigate,
		} );
		return null;
	}
	const node = document.createElement( 'div' );
	await act( async () => {
		createRoot( node ).render(
			<QueryClientProvider client={ createVisitorQueryClient() }>
				<Probe />
			</QueryClientProvider>,
		);
	} );
	return () => holder.flow as BookingFlow;
}

async function mountFlow( overrides: Partial< VisitorConfig > = {}, navigate = jest.fn() ) {
	const flow = await mountForm( overrides, navigate );
	await until( () => flow().state.step === 'services' );
	await act( async () => flow().dispatch( { type: 'CHOOSE_SERVICE', id: '1' } ) );
	await until( () => !! flow().byDate.get( tomorrow ) );
	const slot = flow().byDate.get( tomorrow )![ 0 ];
	await act( async () => {
		flow().dispatch( { type: 'PICK_SLOT', slot, date: tomorrow } );
		flow().dispatch( { type: 'SET_FIELD', key: 'name', value: 'Sam' } );
		flow().dispatch( { type: 'SET_FIELD', key: 'email', value: 'sam@example.com' } );
		flow().dispatch( { type: 'SET_FIELD', key: 'phone', value: '1' } );
	} );
	return flow;
}

beforeEach( () => {
	jest.clearAllMocks();
	window.sessionStorage.clear();
	client.getServices.mockResolvedValue( [
		{
			id: 1,
			name: 'Strategy',
			price: 10000,
			duration: 60,
			deposit_type: 'fixed',
			deposit_amount: 2000,
		},
		{ id: 2, name: 'Call', price: 0, duration: 30 },
	] );
	client.getSlotMonth.mockResolvedValue( {
		[ tomorrow ]: [ '09:00:00-10:00:00', '10:00:00-11:00:00' ],
	} );
} );

const booked = ( overrides = {} ) => ( {
	ok: true,
	data: {
		booking_id: 3,
		client_secret: null,
		status: 'approved',
		manage_token: '3-x',
		start_utc: `${ tomorrow }T09:00:00Z`,
		end_utc: `${ tomorrow }T10:00:00Z`,
		...overrides,
	},
} );

describe( 'useBookingFlow', () => {
	it( 'sends one request for a double submit', async () => {
		let release: ( value: unknown ) => void = () => {};
		client.submitBooking.mockReturnValue( new Promise( resolve => ( release = resolve ) ) );
		const flow = await mountFlow();
		await act( async () => {
			flow().submit();
			flow().submit();
		} );
		expect( client.submitBooking ).toHaveBeenCalledTimes( 1 );
		await act( async () => release( booked() ) );
		expect( flow().state.step ).toBe( 'success' );
	} );

	it( 'refetches the slots after a conflict', async () => {
		client.submitBooking.mockResolvedValue( { ok: false, status: 409 } );
		const flow = await mountFlow();
		const before = client.getSlotMonth.mock.calls.length;
		await act( async () => {
			await flow().submit();
		} );
		expect( flow().state.step ).toBe( 'time' );
		expect( flow().state.fields.email ).toBe( 'sam@example.com' );
		expect( client.getSlotMonth.mock.calls.length ).toBeGreaterThan( before );
	} );

	it( 'treats a 422 slot_unavailable like a conflict and keeps other 422s inline', async () => {
		client.submitBooking.mockResolvedValueOnce( {
			ok: false,
			status: 422,
			code: 'slot_unavailable',
			message: 'This time slot is unavailable.',
		} );
		const flow = await mountFlow();
		await act( async () => {
			await flow().submit();
		} );
		expect( flow().state.step ).toBe( 'time' );
		expect( flow().state.notice ).not.toBe( '' );
		expect( flow().state.errors.form ).toBeUndefined();
	} );

	it( 'sends only the chosen service answers and checks required questions first', async () => {
		client.getServices.mockResolvedValue( [
			{
				id: 1,
				name: 'Wash',
				price: 0,
				duration: 60,
				questions: [
					{ id: 'carsize1', type: 'select', label: 'Car', required: true, options: [ 'S' ] },
				],
			},
			{ id: 2, name: 'Call', price: 0, duration: 30 },
		] );
		client.submitBooking.mockResolvedValue( booked() );
		const flow = await mountFlow();
		let invalid;
		await act( async () => {
			invalid = await flow().submit();
		} );
		expect( invalid ).toBe( 'answers.carsize1' );
		expect( client.submitBooking ).not.toHaveBeenCalled();

		await act( async () => {
			flow().dispatch( { type: 'SET_ANSWER', id: 'carsize1', value: 'S' } );
			flow().dispatch( { type: 'SET_ANSWER', id: 'gone1234', value: 'x' } );
		} );
		await act( async () => {
			await flow().submit();
		} );
		expect( client.submitBooking ).toHaveBeenCalledWith(
			expect.objectContaining( { answers: { carsize1: 'S' } } ),
		);
	} );

	it( 'shows a server answer error on its question, or as a message when the form lacks it', async () => {
		client.getServices.mockResolvedValue( [
			{
				id: 1,
				name: 'Wash',
				price: 0,
				duration: 60,
				questions: [
					{ id: 'plate123', type: 'text', label: 'Plate', required: false, options: [] },
				],
			},
			{ id: 2, name: 'Call', price: 0, duration: 30 },
		] );
		client.submitBooking.mockResolvedValueOnce( {
			ok: false,
			status: 422,
			message: 'Use at most 255 characters.',
			errors: { 'answers.plate123': 'Use at most 255 characters.' },
		} );
		const flow = await mountFlow();
		let invalid;
		await act( async () => {
			invalid = await flow().submit();
		} );
		expect( invalid ).toBe( 'answers.plate123' );
		expect( flow().state.errors[ 'answers.plate123' ] ).toBe( 'Use at most 255 characters.' );

		client.submitBooking.mockResolvedValueOnce( {
			ok: false,
			status: 422,
			message: 'This field is required.',
			errors: { 'answers.new12345': 'This field is required.' },
		} );
		await act( async () => {
			await flow().submit();
		} );
		expect( flow().state.errors.form ).toBe( 'This field is required.' );
	} );

	it( 'reconciles a card payment before showing success', async () => {
		client.submitBooking.mockResolvedValue(
			booked( { client_secret: 'pi_secret', status: 'pending' } ),
		);
		client.syncPayment
			.mockResolvedValueOnce( { ok: true, data: { status: 'pending' } } )
			.mockResolvedValueOnce( { ok: true, data: { status: 'approved' } } );
		const flow = await mountFlow();
		await act( async () => {
			await flow().submit();
		} );
		expect( flow().state.step ).toBe( 'card' );
		await act( async () => {
			await flow().paid();
		} );
		expect( client.syncPayment ).toHaveBeenCalledTimes( 2 );
		expect( flow().state.step ).toBe( 'success' );
	} );

	it( 'redirects only once the booking is approved', async () => {
		const navigate = jest.fn();
		client.submitBooking.mockResolvedValue( booked() );
		const flow = await mountFlow( { redirectUrl: 'https://site.test/thanks' }, navigate );
		await act( async () => {
			await flow().submit();
		} );
		expect( navigate ).toHaveBeenCalledWith( 'https://site.test/thanks' );

		const pending = jest.fn();
		client.submitBooking.mockResolvedValue( booked( { client_secret: 'pi', status: 'pending' } ) );
		client.syncPayment.mockResolvedValue( { ok: true, data: { status: 'pending' } } );
		const card = await mountFlow( { redirectUrl: 'https://site.test/thanks' }, pending );
		await act( async () => {
			await card().submit();
			await card().paid();
		} );
		expect( pending ).not.toHaveBeenCalled();
		expect( card().state.step ).toBe( 'processing' );
	} );

	describe( 'an open card checkout', () => {
		const answer = ( status: string ) => ( { ok: true, data: { status } } );

		async function toCheckout() {
			client.submitBooking.mockResolvedValue(
				booked( { client_secret: 'pi_secret', status: 'pending' } ),
			);
			const flow = await mountFlow();
			await act( async () => {
				await flow().submit();
			} );
			expect( flow().state.step ).toBe( 'card' );
			return flow;
		}

		it( 'comes back after a reload with the same payment and details', async () => {
			await toCheckout();
			client.syncPayment.mockResolvedValue( answer( 'pending' ) );

			const reloaded = await mountForm();
			await until( () => reloaded().state.step === 'card' );

			expect( client.syncPayment ).toHaveBeenCalledWith( '3-x' );
			expect( reloaded().state.booking?.client_secret ).toBe( 'pi_secret' );
			expect( reloaded().state.fields.email ).toBe( 'sam@example.com' );
			expect( reloaded().service?.name ).toBe( 'Strategy' );
			expect( client.submitBooking ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'stays open when the check after a reload gets no answer', async () => {
			await toCheckout();
			client.syncPayment.mockResolvedValue( { ok: false } );

			const reloaded = await mountForm();

			await until( () => reloaded().state.step === 'card' );
		} );

		it( 'shows success, or the thank-you page, when it was paid meanwhile', async () => {
			await toCheckout();
			client.syncPayment.mockResolvedValue( answer( 'approved' ) );
			const reloaded = await mountForm();
			await until( () => reloaded().state.step === 'success' );

			await toCheckout();
			const navigate = jest.fn();
			await mountForm( { redirectUrl: 'https://site.test/thanks' }, navigate );
			await until( () => navigate.mock.calls.length > 0 );
			expect( navigate ).toHaveBeenCalledWith( 'https://site.test/thanks' );
		} );

		it( 'starts over once the hold has ended', async () => {
			await toCheckout();
			client.syncPayment.mockResolvedValue( answer( 'expired' ) );

			for ( let visit = 0; visit < 2; visit++ ) {
				const reloaded = await mountForm();
				await until( () => reloaded().state.step === 'services' );
			}

			expect( client.syncPayment ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'frees the time when the visitor leaves and keeps their details', async () => {
			const flow = await toCheckout();
			client.abandonPayment.mockResolvedValue( answer( 'expired' ) );
			await act( async () => {
				await flow().leaveCheckout();
			} );

			expect( client.abandonPayment ).toHaveBeenCalledWith( '3-x' );
			expect( flow().state ).toMatchObject( {
				step: 'time',
				slot: null,
				booking: null,
				notice: '',
			} );
			expect( flow().state.fields.name ).toBe( 'Sam' );
		} );

		it( 'confirms instead of leaving when the payment had arrived', async () => {
			const flow = await toCheckout();
			client.abandonPayment.mockResolvedValue( answer( 'approved' ) );
			await act( async () => {
				await flow().leaveCheckout();
			} );

			expect( flow().state.step ).toBe( 'success' );
		} );

		it( 'explains a hold that ran out', async () => {
			const flow = await toCheckout();
			client.abandonPayment.mockResolvedValue( answer( 'expired' ) );
			await act( async () => {
				await flow().checkoutClosed();
			} );

			expect( flow().state.step ).toBe( 'time' );
			expect( flow().state.notice ).toContain( 'no longer held' );
		} );
	} );
} );
