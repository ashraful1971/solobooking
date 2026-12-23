import { useCallback, useEffect, useState } from '@wordpress/element';

export const ADVANCE_MS = 3400;

/**
 * Step through a course of stops, optionally auto-advancing. Never plays while motion is reduced
 * or the tab is hidden.
 * @param count
 * @param active
 * @param reduced
 */
export const useTourPlayer = ( count: number, active: boolean, reduced: boolean ) => {
	const last = Math.max( 0, count - 1 );
	const [ current, setCurrent ] = useState( 0 );
	const [ playing, setPlaying ] = useState( false );

	useEffect( () => {
		if ( active ) {
			setCurrent( 0 );
			setPlaying( ! reduced && count > 1 );
		} else {
			setPlaying( false );
		}
	}, [ active, reduced, count ] );

	useEffect( () => {
		if ( ! playing ) {
			return;
		}
		const timer = window.setTimeout( () => {
			setCurrent( index => Math.min( index + 1, last ) );
		}, ADVANCE_MS );
		return () => window.clearTimeout( timer );
	}, [ playing, current, last ] );

	useEffect( () => {
		if ( playing && current >= last ) {
			setPlaying( false );
		}
	}, [ playing, current, last ] );

	useEffect( () => {
		const pause = () => document.hidden && setPlaying( false );
		document.addEventListener( 'visibilitychange', pause );
		return () => document.removeEventListener( 'visibilitychange', pause );
	}, [] );

	const goTo = useCallback(
		( index: number ) => {
			setPlaying( false );
			setCurrent( Math.max( 0, Math.min( last, index ) ) );
		},
		[ last ],
	);

	const toggle = useCallback( () => {
		if ( playing ) {
			setPlaying( false );
		} else if ( current >= last ) {
			setCurrent( 0 );
			setPlaying( true );
		} else {
			setPlaying( true );
		}
	}, [ playing, current, last ] );

	return { current, last, playing, goTo, toggle, pause: () => setPlaying( false ) };
};
