// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { editableValue, fillPlaceholders, insertToken, overrideFor } from './templates';

describe( 'email templates', () => {
	it( 'adds a space before a token that would touch a word', () => {
		expect( insertToken( 'Hi', { start: 2, end: 2 }, 'customer_name', 200 ) ).toEqual( {
			value: 'Hi {customer_name}',
			caret: 18,
		} );
		expect( insertToken( 'Hi ', { start: 3, end: 3 }, 'service', 200 )?.value ).toBe(
			'Hi {service}',
		);
		expect( insertToken( '', { start: 0, end: 0 }, 'service', 200 )?.value ).toBe( '{service}' );
	} );

	it( 'replaces the selection', () => {
		expect( insertToken( 'Hi NAME!', { start: 3, end: 7 }, 'customer_name', 200 ) ).toEqual( {
			value: 'Hi {customer_name}!',
			caret: 18,
		} );
	} );

	it( 'refuses when the field would be too long', () => {
		expect( insertToken( 'x'.repeat( 195 ), { start: 195, end: 195 }, 'service', 200 ) ).toBeNull();
	} );

	it( 'fills known placeholders and leaves other braces', () => {
		expect(
			fillPlaceholders( 'Hi {customer_name}, {unknown} and {service}', {
				customer_name: 'Jordan',
				service: 'Consultation',
			} ),
		).toBe( 'Hi Jordan, {unknown} and Consultation' );
	} );

	it( 'stores only real overrides', () => {
		expect( editableValue( '', 'Default' ) ).toBe( 'Default' );
		expect( editableValue( 'Mine', 'Default' ) ).toBe( 'Mine' );
		expect( overrideFor( 'Default', 'Default' ) ).toBe( '' );
		expect( overrideFor( '   ', 'Default' ) ).toBe( '' );
		expect( overrideFor( 'Mine', 'Default' ) ).toBe( 'Mine' );
	} );
} );
