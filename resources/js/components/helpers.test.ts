// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { AVATAR_TONES, initialsOf, toneFor } from './atoms/Avatar';
import { dateTileParts } from './atoms/DateTile';
import { rangeText } from './molecules/Pagination';

describe( 'Avatar', () => {
	it( 'gives the same seed the same tone every time', () => {
		expect( toneFor( 'jordan@example.com' ) ).toBe( toneFor( 'jordan@example.com' ) );
		expect( AVATAR_TONES ).toContain( toneFor( 'Maya Bennett' ) );
	} );

	it( 'spreads different seeds over more than one tone', () => {
		const tones = new Set( [ 'Ana', 'Ben', 'Cleo', 'Dev', 'Eli', 'Fay', 'Gus' ].map( toneFor ) );
		expect( tones.size ).toBeGreaterThan( 1 );
	} );

	it( 'uses up to two initials', () => {
		expect( initialsOf( 'Maya  Bennett Jones' ) ).toBe( 'MB' );
		expect( initialsOf( 'émile' ) ).toBe( 'É' );
		expect( initialsOf( '  ' ) ).toBe( '?' );
	} );
} );

describe( 'Pagination rangeText', () => {
	it( 'shows the visible range and the total', () => {
		expect( rangeText( 1, 10, 42 ) ).toBe( '1–10 of 42' );
		expect( rangeText( 5, 10, 42 ) ).toBe( '41–42 of 42' );
	} );
} );

describe( 'DateTile', () => {
	const date = new Date( 2026, 11, 16, 12 );

	it( 'shows the short weekday and day in English', () => {
		expect( dateTileParts( date, 'en-US' ) ).toEqual( { weekday: 'WED', day: '16' } );
	} );

	it( 'formats for a right-to-left locale', () => {
		const parts = dateTileParts( date, 'ar-EG' );
		expect( parts.weekday ).toBe(
			new Intl.DateTimeFormat( 'ar-EG', { weekday: 'short' } ).format( date ),
		);
		expect( parts.day ).toBe(
			new Intl.DateTimeFormat( 'ar-EG', { day: 'numeric' } ).format( date ),
		);
	} );
} );
