// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import {
	bufferOptionLabel,
	bufferOptions,
	draftToPayload,
	duplicateName,
	durationOptions,
	estimate,
	recordToPayload,
	toDraft,
	validateDraft,
} from './draft';
import type { BookingType } from '@/types/api';

const record: BookingType = {
	id: 1,
	name: 'Strategy session',
	description: 'A focused hour.',
	duration: 60,
	price: 12000,
	buffer_time: 15,
	deposit_type: 'percent',
	deposit_amount: 25,
	active: true,
	tile_color: 'peach',
	bookings_count: 18,
};

describe( 'toDraft', () => {
	it( 'defaults a new service to 60 minutes and active', () => {
		expect( toDraft( null, 'new' ) ).toMatchObject( {
			name: '',
			duration: 60,
			active: true,
			depositKind: '',
		} );
	} );

	it( 'loads the stored values', () => {
		expect( toDraft( record, 'edit' ) ).toMatchObject( {
			priceText: '120.00',
			depositKind: 'percent',
			depositText: '25',
			buffer: 15,
		} );
		expect(
			toDraft( { ...record, price: 15000, deposit_type: 'fixed', deposit_amount: 5000 }, 'edit' ),
		).toMatchObject( { depositKind: 'fixed', depositText: '50.00' } );
	} );

	it( 'reads a stored fixed zero deposit, or a free service, as no deposit', () => {
		expect(
			toDraft( { ...record, deposit_type: 'fixed', deposit_amount: 0 }, 'edit' ).depositKind,
		).toBe( '' );
		expect( toDraft( { ...record, price: 0 }, 'edit' ).depositKind ).toBe( '' );
	} );

	it( 'copies a service as an inactive draft', () => {
		expect( toDraft( record, 'duplicate' ) ).toMatchObject( {
			name: 'Strategy session (copy)',
			duration: 60,
			depositKind: 'percent',
			active: false,
		} );
	} );
} );

describe( 'duplicateName', () => {
	it( 'fits 255 characters', () => {
		const copy = duplicateName( 'x'.repeat( 255 ) );
		expect( Array.from( copy ) ).toHaveLength( 255 );
		expect( copy.endsWith( ' (copy)' ) ).toBe( true );
	} );
} );

describe( 'validateDraft', () => {
	const draft = toDraft( record, 'edit' );

	it( 'accepts a stored service', () => {
		expect( validateDraft( draft ) ).toEqual( {} );
	} );

	it( 'flags unreadable and overlarge prices', () => {
		[ '1e400', 'abc', '99999999' ].forEach( priceText => {
			expect( validateDraft( { ...draft, priceText } ).price ).toBeTruthy();
		} );
	} );

	it( 'flags a negative price inline', () => {
		expect( validateDraft( { ...draft, priceText: '-5' } ).price ).toBeTruthy();
	} );

	it( 'needs a whole percentage from 1 to 100', () => {
		[ '', '0', '101', '12.5', 'x' ].forEach( depositText => {
			expect( validateDraft( { ...draft, depositText } ).deposit ).toBeTruthy();
		} );
		[ '1', '100' ].forEach( depositText => {
			expect( validateDraft( { ...draft, depositText } ).deposit ).toBeUndefined();
		} );
	} );

	it( 'keeps a fixed deposit above zero and within the price', () => {
		const fixed = { ...draft, depositKind: 'fixed' as const };
		expect( validateDraft( { ...fixed, depositText: '' } ).deposit ).toBeTruthy();
		expect( validateDraft( { ...fixed, depositText: '0' } ).deposit ).toBeTruthy();
		expect( validateDraft( { ...fixed, depositText: '120.01' } ).deposit ).toBe(
			'The deposit cannot be more than the price.',
		);
		expect( validateDraft( { ...fixed, depositText: '120' } ).deposit ).toBeUndefined();
	} );

	it( 'ignores the deposit on a free service', () => {
		expect( validateDraft( { ...draft, priceText: '', depositText: 'junk' } ) ).toEqual( {} );
	} );
} );

describe( 'draftToPayload', () => {
	it( 'sends cents and the deposit in its own unit', () => {
		expect( draftToPayload( toDraft( record, 'edit' ) ) ).toEqual( {
			name: 'Strategy session',
			description: 'A focused hour.',
			duration: 60,
			price: 12000,
			buffer_time: 15,
			deposit_type: 'percent',
			deposit_amount: 25,
			active: 1,
			questions: [],
		} );
		expect(
			draftToPayload(
				toDraft( { ...record, price: 15000, deposit_type: 'fixed', deposit_amount: 5000 }, 'edit' ),
			),
		).toMatchObject( { price: 15000, deposit_type: 'fixed', deposit_amount: 5000 } );
	} );

	it( 'sends no deposit as fixed zero, also for a free service', () => {
		const none = { ...toDraft( record, 'edit' ), depositKind: '' as const };
		expect( draftToPayload( none ) ).toMatchObject( { deposit_type: 'fixed', deposit_amount: 0 } );
		expect( draftToPayload( { ...toDraft( record, 'edit' ), priceText: '' } ) ).toMatchObject( {
			price: 0,
			deposit_type: 'fixed',
			deposit_amount: 0,
		} );
	} );

	it( 'trims the text fields', () => {
		const payload = draftToPayload( {
			...toDraft( null, 'new' ),
			name: '  Cut ',
			description: ' x ',
		} );
		expect( payload ).toMatchObject( { name: 'Cut', description: 'x', price: 0, active: 1 } );
	} );
} );

describe( 'recordToPayload', () => {
	it( 'resaves only the editable fields with the new visibility', () => {
		const payload = recordToPayload( record, false );
		expect( payload.active ).toBe( 0 );
		expect( Object.keys( payload ).sort() ).toEqual(
			[
				'active',
				'buffer_time',
				'deposit_amount',
				'deposit_type',
				'description',
				'duration',
				'name',
				'price',
				'questions',
			].sort(),
		);
	} );

	it( 'keeps the questions, so the Active switch never drops them', () => {
		const question = {
			id: 'carsize1',
			type: 'select' as const,
			label: 'Car size',
			required: true,
			options: [ 'Small', 'Large' ],
		};
		expect( recordToPayload( { ...record, questions: [ question ] }, true ).questions ).toEqual( [
			question,
		] );
	} );
} );

describe( 'estimate', () => {
	it( 'adds the buffer to the time and shows the deposit', () => {
		expect( estimate( toDraft( record, 'edit' ), 0 ) ).toEqual( { minutes: 75, deposit: 3000 } );
	} );

	it( 'falls back to the default buffer', () => {
		expect( estimate( { ...toDraft( record, 'edit' ), buffer: 0 }, 10 ).minutes ).toBe( 70 );
	} );

	it( 'shows no deposit while the deposit is invalid', () => {
		expect( estimate( { ...toDraft( record, 'edit' ), depositText: '' }, 0 ).deposit ).toBe( 0 );
	} );
} );

describe( 'options', () => {
	it( 'always include the current value', () => {
		expect( durationOptions( 50 ) ).toContain( 50 );
		expect( durationOptions( 60 ).filter( n => n === 60 ) ).toHaveLength( 1 );
		expect( bufferOptions( 20 ) ).toEqual( [ 0, 5, 10, 15, 20, 30, 60 ] );
	} );

	it( 'labels no buffer by what the server will do', () => {
		expect( bufferOptionLabel( 0, 0 ) ).toBe( 'None' );
		expect( bufferOptionLabel( 0, 10 ) ).toBe( 'Default (10 min)' );
		expect( bufferOptionLabel( 15, 10 ) ).toBe( '15 min' );
	} );
} );
