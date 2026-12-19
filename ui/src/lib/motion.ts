import { createContext, useContext, useEffect, useState } from '@wordpress/element';

const QUERY = '(prefers-reduced-motion: reduce)';

/** The owner's "Reduce motion" layout preference, provided by the app shell. */
export const MotionPreferenceContext = createContext( false );

export const resolveReducedMotion = ( osPrefersReduced: boolean, ownerPrefersReduced: boolean ) =>
	osPrefersReduced || ownerPrefersReduced;

const osPrefersReduced = () =>
	typeof window !== 'undefined' &&
	typeof window.matchMedia === 'function' &&
	window.matchMedia( QUERY ).matches;

/** True when JS-driven animation (count-ups, WAAPI) should be skipped. */
export const useReducedMotion = (): boolean => {
	const preference = useContext( MotionPreferenceContext );
	const [ os, setOs ] = useState( osPrefersReduced );

	useEffect( () => {
		if ( typeof window.matchMedia !== 'function' ) {
			return;
		}
		const media = window.matchMedia( QUERY );
		const onChange = () => setOs( media.matches );
		media.addEventListener( 'change', onChange );
		return () => media.removeEventListener( 'change', onChange );
	}, [] );

	return resolveReducedMotion( os, preference );
};
