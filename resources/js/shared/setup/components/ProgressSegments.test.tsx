// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, expect, it } from '@jest/globals';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import ProgressSegments from './ProgressSegments';

const render = ( total: number, done: number ) => {
	const container = document.createElement( 'div' );
	flushSync( () =>
		createRoot( container ).render( <ProgressSegments total={ total } done={ done } /> ),
	);
	return container.innerHTML;
};

describe( 'ProgressSegments', () => {
	it( 'draws one segment per step and fills only the completed ones', () => {
		const html = render( 4, 3 );
		expect( html.match( /<i /g ) ).toHaveLength( 4 );
		expect( html.match( /bg-switch-on/g ) ).toHaveLength( 3 );
	} );

	it( 'is decorative', () => {
		expect( render( 3, 0 ) ).toContain( 'aria-hidden="true"' );
		expect( render( 3, 0 ) ).not.toContain( 'bg-switch-on' );
	} );
} );
