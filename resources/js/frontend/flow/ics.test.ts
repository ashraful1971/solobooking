// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { buildIcs, escapeText, fold } from './ics';

describe( 'buildIcs', () => {
	const ics = buildIcs( {
		id: 42,
		host: 'example.com',
		service: 'Strategy; session, deep\\dive',
		business: 'Bennett Studio',
		startUtc: '2026-12-16T14:00:00Z',
		endUtc: '2026-12-16T15:00:00Z',
		now: new Date( '2026-12-01T10:00:00Z' ),
	} );

	it( 'uses UTC stamps, a stable UID and CRLF line ends', () => {
		expect( ics ).toContain( 'UID:booking-42@example.com\r\n' );
		expect( ics ).toContain( 'DTSTART:20261216T140000Z\r\n' );
		expect( ics ).toContain( 'DTEND:20261216T150000Z\r\n' );
		expect( ics ).toContain( 'DTSTAMP:20261201T100000Z\r\n' );
		expect( ics.endsWith( 'END:VCALENDAR\r\n' ) ).toBe( true );
		expect( ics.replace( /\r\n/g, '' ) ).not.toContain( '\n' );
	} );

	it( 'escapes text values', () => {
		expect( ics ).toContain( 'SUMMARY:Strategy\\; session\\, deep\\\\dive with Bennett Studio' );
		expect( escapeText( 'a\nb' ) ).toBe( 'a\\nb' );
	} );

	it( 'folds long lines at 75 octets', () => {
		const folded = fold( 'SUMMARY:' + 'é'.repeat( 80 ) );
		const lines = folded.split( '\r\n' );
		expect( lines.length ).toBeGreaterThan( 1 );
		for ( const line of lines ) {
			expect( Buffer.byteLength( line, 'utf8' ) ).toBeLessThanOrEqual( 75 );
		}
		expect( lines[ 1 ].startsWith( ' ' ) ).toBe( true );
	} );
} );
