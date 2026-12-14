import { useCallback, useEffect, useRef, useState } from '@wordpress/element';

// Plays the exit animation, then calls onClosed. Escape closes too.
export function useAnimatedClose( onClosed: () => void, durationMs: number ) {
	const [ isClosing, setIsClosing ] = useState( false );
	const timer = useRef< ReturnType< typeof setTimeout > >();

	const close = useCallback( () => {
		if ( timer.current ) {
			return;
		}
		setIsClosing( true );
		timer.current = setTimeout( onClosed, durationMs );
	}, [ onClosed, durationMs ] );

	useEffect( () => {
		const onKeyDown = ( e: KeyboardEvent ) => {
			if ( e.key === 'Escape' ) {
				close();
			}
		};
		document.addEventListener( 'keydown', onKeyDown );
		return () => document.removeEventListener( 'keydown', onKeyDown );
	}, [ close ] );

	useEffect( () => () => clearTimeout( timer.current ), [] );

	return { isClosing, close };
}
