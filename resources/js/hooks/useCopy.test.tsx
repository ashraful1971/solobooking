// eslint-disable-next-line import/no-extraneous-dependencies
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useCopy, type CopyState } from './useCopy';

( globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean } ).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let hook: ReturnType< typeof useCopy >;

const Probe = ( { initial }: { initial?: CopyState } ) => {
	hook = useCopy( initial );
	return null;
};

const setClipboard = ( writeText: ( text: string ) => Promise< void > ) =>
	Object.defineProperty( navigator, 'clipboard', { value: { writeText }, configurable: true } );

const copy = async () => {
	let copied: boolean | undefined;
	await act( async () => {
		copied = await hook.copy( 'text' );
	} );
	return copied;
};

beforeEach( () => {
	jest.useFakeTimers();
	root = createRoot( document.createElement( 'div' ) );
} );

afterEach( () => {
	act( () => root.unmount() );
	jest.useRealTimers();
} );

describe( 'useCopy', () => {
	it( 'reports a copy, then returns to idle', async () => {
		setClipboard( async () => undefined );
		act( () => root.render( <Probe /> ) );
		expect( await copy() ).toBe( true );
		expect( hook.state ).toBe( 'copied' );
		act( () => jest.advanceTimersByTime( 1800 ) );
		expect( hook.state ).toBe( 'idle' );
	} );

	it( 'stays failed until reset, even right after a successful copy', async () => {
		setClipboard( async () => undefined );
		act( () => root.render( <Probe /> ) );
		await copy();
		setClipboard( () => Promise.reject( new Error( 'denied' ) ) );
		expect( await copy() ).toBe( false );
		act( () => jest.advanceTimersByTime( 5000 ) );
		expect( hook.state ).toBe( 'failed' );
		act( () => hook.reset() );
		expect( hook.state ).toBe( 'idle' );
	} );

	it( 'can start failed', () => {
		act( () => root.render( <Probe initial="failed" /> ) );
		expect( hook.state ).toBe( 'failed' );
	} );
} );
