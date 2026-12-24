// eslint-disable-next-line import/no-extraneous-dependencies
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import FilterChips from './FilterChips';
import SortHeader from './SortHeader';

( globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean } ).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const mount = ( node: JSX.Element ) => {
	act( () => root.render( node ) );
	return Array.from( container.querySelectorAll( 'button' ) );
};

beforeEach( () => {
	container = document.createElement( 'div' );
	document.body.appendChild( container );
	root = createRoot( container );
} );

afterEach( () => {
	act( () => root.unmount() );
	container.remove();
} );

describe( 'SortHeader', () => {
	const columns = [
		{ value: 'name' as const, label: 'Client' },
		{ value: 'paid' as const, label: 'Total paid' },
	];

	it( 'names the sorted column with its direction and marks only that one', () => {
		const [ name, paid ] = mount(
			<SortHeader
				label="Sort clients"
				columns={ columns }
				sort="paid"
				direction="desc"
				onSort={ () => undefined }
			/>,
		);
		expect( container.querySelector( '[role="group"]' )?.getAttribute( 'aria-label' ) ).toBe(
			'Sort clients',
		);
		expect( name.getAttribute( 'aria-label' ) ).toBe( 'Sort by Client' );
		expect( name.hasAttribute( 'data-order' ) ).toBe( false );
		expect( paid.getAttribute( 'aria-label' ) ).toBe( 'Sort by Total paid, currently descending' );
		expect( paid.textContent ).toBe( 'Total paid↓' );
	} );

	it( 'reports the chosen column', () => {
		const onSort = jest.fn();
		const [ name ] = mount(
			<SortHeader
				label="Sort clients"
				columns={ columns }
				sort="paid"
				direction="asc"
				onSort={ onSort }
			/>,
		);
		act( () => name.click() );
		expect( onSort ).toHaveBeenCalledWith( 'name' );
	} );
} );

describe( 'FilterChips', () => {
	it( 'renders nothing without filters', () => {
		mount( <FilterChips filters={ [] } onRemove={ () => undefined } /> );
		expect( container.innerHTML ).toBe( '' );
	} );

	it( 'names each chip after its filter and reports its key', () => {
		const onRemove = jest.fn();
		const [ chip ] = mount(
			<FilterChips filters={ [ { key: 'method', label: 'Card' } ] } onRemove={ onRemove } />,
		);
		expect( chip.getAttribute( 'aria-label' ) ).toBe( 'Remove Card filter' );
		act( () => chip.click() );
		expect( onRemove ).toHaveBeenCalledWith( 'method' );
	} );
} );
