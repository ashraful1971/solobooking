// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { draftReducer, EMPTY_DRAFT } from './draft';
import { overlapsSameType, visibleEntries } from './exceptions';

const saved = [
	{
		id: 1,
		type: 'block' as const,
		title: 'Winter break',
		date: '2026-12-24',
		start: '00:00',
		end: '00:00',
		all_day: true,
	},
	{
		id: 2,
		type: 'open' as const,
		title: null,
		date: '2026-12-20',
		start: '10:00',
		end: '12:00',
		all_day: false,
	},
];

describe( 'date entries', () => {
	it( 'hides staged removals and adds staged entries in date order', () => {
		let draft = draftReducer( EMPTY_DRAFT, { type: 'stageDelete', id: 2 } );
		draft = draftReducer( draft, {
			type: 'stageCreate',
			entry: { tempId: 't', type: 'open', date: '2026-12-22', start: 540, end: 600, title: '' },
		} );
		const entries = visibleEntries( saved, draft );
		expect( entries.map( entry => entry.key ) ).toEqual( [ 't', 'saved-1' ] );
		expect( entries[ 1 ] ).toMatchObject( { start: 0, end: 1440, title: 'Winter break' } );
	} );

	it( 'detects overlaps of the same type only', () => {
		const entries = visibleEntries( saved, EMPTY_DRAFT );
		expect(
			overlapsSameType( entries, {
				type: 'block',
				date: '2026-12-24',
				start: 540,
				end: 600,
				title: '',
			} ),
		).toBe( true );
		expect(
			overlapsSameType( entries, {
				type: 'open',
				date: '2026-12-24',
				start: 540,
				end: 600,
				title: '',
			} ),
		).toBe( false );
		expect(
			overlapsSameType( entries, {
				type: 'open',
				date: '2026-12-20',
				start: 720,
				end: 780,
				title: '',
			} ),
		).toBe( false );
	} );
} );
