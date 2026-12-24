import { useEffect, useRef, useState } from '@wordpress/element';

const COPIED_MS = 1800;

export type CopyState = 'idle' | 'copied' | 'failed';

/**
 * Copies text and reports the outcome: `copied` for a moment, or `failed` until `reset`, so the
 * component can offer the text for copying by hand.
 * @param initial `failed` when a copy already failed elsewhere
 */
export const useCopy = ( initial: CopyState = 'idle' ) => {
	const [ state, setState ] = useState< CopyState >( initial );
	const timer = useRef( 0 );

	useEffect( () => () => window.clearTimeout( timer.current ), [] );

	const copy = async ( text: string ): Promise< boolean > => {
		window.clearTimeout( timer.current );
		try {
			await navigator.clipboard.writeText( text );
		} catch {
			setState( 'failed' );
			return false;
		}
		setState( 'copied' );
		timer.current = window.setTimeout( () => setState( 'idle' ), COPIED_MS );
		return true;
	};

	return { state, copy, reset: () => setState( 'idle' ) };
};
