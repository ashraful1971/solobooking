// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import {
	changedKeys,
	changedSections,
	draftReducer,
	EMPTY_DRAFT,
	type PendingException,
} from './draft';
import { fromServer } from './values';

const saved = fromServer( { bio: 'Hello', buffer_after: '0' } );
const entry: PendingException = {
	tempId: 't1',
	type: 'block',
	date: '2026-12-24',
	start: 0,
	end: 1440,
	title: '',
};

describe( 'settings draft', () => {
	it( 'drops a value typed back to the saved one', () => {
		let draft = draftReducer( EMPTY_DRAFT, { type: 'set', key: 'bio', value: 'Hi', saved } );
		expect( changedKeys( draft, saved ) ).toEqual( [ 'bio' ] );
		draft = draftReducer( draft, { type: 'set', key: 'bio', value: 'Hello', saved } );
		expect( draft.values ).toEqual( {} );
		expect( changedSections( draft, saved ).size ).toBe( 0 );
	} );

	it( 'maps keys, dates and the redirect mode to sections', () => {
		let draft = draftReducer( EMPTY_DRAFT, { type: 'set', key: 'bio', value: 'Hi', saved } );
		draft = draftReducer( draft, { type: 'set', key: 'buffer_after', value: '10', saved } );
		draft = draftReducer( draft, {
			type: 'set',
			key: 'email_reminder_subject',
			value: 'Soon',
			saved,
		} );
		expect( [ ...changedSections( draft, saved ) ].sort() ).toEqual( [
			'profile',
			'rules',
			'templates',
		] );

		expect( [
			...changedSections( draftReducer( EMPTY_DRAFT, { type: 'stageCreate', entry } ), saved ),
		] ).toEqual( [ 'availability' ] );
		expect( [
			...changedSections( draftReducer( EMPTY_DRAFT, { type: 'stageDelete', id: 4 } ), saved ),
		] ).toEqual( [ 'availability' ] );
		expect( [
			...changedSections(
				draftReducer( EMPTY_DRAFT, { type: 'redirectMode', mode: 'redirect' } ),
				saved,
			),
		] ).toEqual( [ 'booking-form' ] );
		expect(
			changedSections(
				draftReducer( EMPTY_DRAFT, { type: 'redirectMode', mode: 'message' } ),
				saved,
			).size,
		).toBe( 0 );
	} );

	it( 'keeps a value edited again while it was being saved', () => {
		let draft = draftReducer( EMPTY_DRAFT, { type: 'set', key: 'bio', value: 'Newer', saved } );
		draft = draftReducer( draft, { type: 'set', key: 'buffer_after', value: '10', saved } );
		draft = draftReducer( draft, {
			type: 'optionsSaved',
			sent: { bio: 'Older', buffer_after: '10' },
		} );
		expect( draft.values ).toEqual( { bio: 'Newer' } );
	} );

	it( 'removes saved dates and their errors, and discards everything', () => {
		let draft = draftReducer( EMPTY_DRAFT, { type: 'stageCreate', entry } );
		draft = draftReducer( draft, {
			type: 'setErrors',
			errors: { 'exception:t1': 'Invalid time range.' },
		} );
		draft = draftReducer( draft, { type: 'created', tempId: 't1' } );
		expect( draft.creates ).toEqual( [] );
		expect( draft.errors ).toEqual( {} );

		draft = draftReducer( draft, { type: 'stageDelete', id: 3 } );
		draft = draftReducer( draft, { type: 'stageDelete', id: 3 } );
		expect( draft.deletes ).toEqual( [ 3 ] );
		draft = draftReducer( draft, { type: 'set', key: 'bio', value: 'Hi', saved } );
		expect( draftReducer( draft, { type: 'discard' } ) ).toEqual( EMPTY_DRAFT );
	} );
} );
