// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { sections } from '../registry';
import { normalize, searchSettings } from './search';

const weekdays = [
	'monday',
	'tuesday',
	'wednesday',
	'thursday',
	'friday',
	'saturday',
	'sunday',
].map( key => ( {
	key,
	name: key.charAt( 0 ).toUpperCase() + key.slice( 1 ),
} ) );
const search = ( query: string ) => searchSettings( sections(), query, weekdays );

describe( 'settings search', () => {
	it( 'normalizes case, separators and spaces', () => {
		expect( normalize( '  Reply_to   E-mail ' ) ).toBe( 'reply to e mail' );
	} );

	it( 'ranks field names above search words and sorts sections by their best match', () => {
		const results = search( 'email' );
		expect( results[ 0 ].matches[ 0 ].label ).toBe( 'Contact email' );
		const notifications = results.find( result => result.section.id === 'notifications' )!;
		expect( notifications.matches.map( match => match.key ) ).toEqual( [
			'reply_to_email',
			'reminder_hours',
			'notif_new_booking',
		] );
		expect( search( 'time zone' )[ 0 ].matches[ 0 ].key ).toBe( 'business_timezone' );
	} );

	it( 'needs every word to match somewhere', () => {
		expect( search( 'stripe webhook' )[ 0 ].matches.map( match => match.key ) ).toEqual( [
			'card_payments',
		] );
		expect( search( 'stripe unicorn' ) ).toEqual( [] );
	} );

	it( 'groups results under their section', () => {
		const results = search( 'reminder' );
		expect( results.map( result => result.section.id ) ).toEqual( [
			'notifications',
			'templates',
		] );
		expect( results[ 1 ].matches.map( match => match.key ) ).toEqual( [
			'email_reminder_subject',
			'email_reminder_message',
		] );
	} );

	it( 'jumps to a weekday from three letters', () => {
		const results = search( 'satur' );
		expect( results[ 0 ].matches ).toEqual( [
			{ key: 'day-saturday', label: 'Saturday hours', rank: 2 },
		] );
		expect( search( 'sa' ) ).not.toEqual( results );
	} );

	it( 'finds time off by its search words and reports no results', () => {
		expect( search( 'holidays' )[ 0 ].matches[ 0 ].key ).toBe( 'exceptions' );
		expect( search( 'zzz' ) ).toEqual( [] );
		expect( search( '   ' ) ).toEqual( [] );
	} );
} );
