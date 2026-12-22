// eslint-disable-next-line import/no-extraneous-dependencies
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import Avatar from '@/components/atoms/Avatar';
import CopyField from './CopyField';

( globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean } ).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const mount = ( node: JSX.Element ) => {
	act( () => root.render( node ) );
	return container.querySelector( 'button' ) as HTMLButtonElement;
};

const setClipboard = ( writeText: ( text: string ) => Promise< void > ) =>
	Object.defineProperty( navigator, 'clipboard', { value: { writeText }, configurable: true } );

beforeEach( () => {
	container = document.createElement( 'div' );
	document.body.appendChild( container );
	root = createRoot( container );
} );

afterEach( () => {
	act( () => root.unmount() );
	container.remove();
	document.body.innerHTML = '';
	jest.useRealTimers();
} );

describe( 'CopyField row', () => {
	it( 'is named after its action and value', () => {
		const button = mount(
			<CopyField variant="row" label="Copy email" value="jordan@example.com" />,
		);
		expect( button.getAttribute( 'aria-label' ) ).toBe( 'Copy email, jordan@example.com' );
		expect( button.getAttribute( 'title' ) ).toBe( 'Copy email' );
	} );

	it( 'copies, reports it and shows the check for 1.8 s', async () => {
		jest.useFakeTimers();
		const written: string[] = [];
		setClipboard( async text => {
			written.push( text );
		} );
		const onCopied = jest.fn();
		const button = mount(
			<CopyField
				variant="row"
				label="Copy email"
				value="jordan@example.com"
				onCopied={ onCopied }
			/>,
		);

		await act( async () => button.click() );
		expect( written ).toEqual( [ 'jordan@example.com' ] );
		expect( onCopied ).toHaveBeenCalledTimes( 1 );
		expect( button.getAttribute( 'data-copied' ) ).toBe( 'true' );

		act( () => jest.advanceTimersByTime( 1700 ) );
		expect( button.getAttribute( 'data-copied' ) ).toBe( 'true' );
		act( () => jest.advanceTimersByTime( 100 ) );
		expect( button.hasAttribute( 'data-copied' ) ).toBe( false );
	} );

	it( 'opens a manual-copy dialog when the clipboard refuses', async () => {
		setClipboard( () => Promise.reject( new Error( 'denied' ) ) );
		const onCopied = jest.fn();
		const button = mount(
			<CopyField
				variant="row"
				label="Copy email"
				value="jordan@example.com"
				onCopied={ onCopied }
			/>,
		);

		await act( async () => button.click() );
		const dialog = document.querySelector( '[role="dialog"]' ) as HTMLElement;
		expect( dialog ).not.toBeNull();
		expect( dialog.textContent ).toContain( 'Copy email' );
		expect( ( dialog.querySelector( 'input' ) as HTMLInputElement ).value ).toBe(
			'jordan@example.com',
		);
		expect( onCopied ).not.toHaveBeenCalled();
	} );
} );

describe( 'Avatar xl', () => {
	it( 'keeps the tone of its seed', () => {
		act( () => root.render( <Avatar name="Jordan Lee" seed="jordan@example.com" size="xl" /> ) );
		const avatar = container.firstElementChild as HTMLElement;
		expect( avatar.className ).toContain( 'size-16' );

		const again = document.createElement( 'div' );
		const other = createRoot( again );
		act( () => other.render( <Avatar name="Someone else" seed="jordan@example.com" size="sm" /> ) );
		const tone = ( el: Element ) => el.className.split( ' ' ).filter( c => c.startsWith( 'bg-' ) );
		expect( tone( again.firstElementChild as Element ) ).toEqual( tone( avatar ) );
		act( () => other.unmount() );
	} );
} );
