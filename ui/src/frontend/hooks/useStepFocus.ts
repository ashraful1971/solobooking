import { useEffect, useRef, useState } from '@wordpress/element';
import type { RefObject } from 'react';

const reducedMotion = () =>
	typeof window.matchMedia === 'function' &&
	window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

/**
 * On every step change after the first render: move focus to the step heading and, when the
 * form's top has scrolled out of view, bring it back. Returns whether a step change happened
 * (the `flowing` class that enables the arrival animation).
 * @param app     The `.app` element.
 * @param stepKey Changes whenever the visible step changes.
 */
export function useStepFocus( app: RefObject< HTMLElement >, stepKey: string ): boolean {
	const first = useRef( true );
	const [ flowing, setFlowing ] = useState( false );

	useEffect( () => {
		if ( first.current ) {
			first.current = false;
			return;
		}
		setFlowing( true );
		const node = app.current;
		if ( ! node ) {
			return;
		}
		const above = node.getBoundingClientRect().top < 0;
		if ( above ) {
			node.scrollIntoView( { block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' } );
		}
		node.querySelector< HTMLElement >( '[data-step-heading]' )?.focus( { preventScroll: ! above } );
	}, [ app, stepKey ] );

	return flowing;
}
