import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import { toast } from '@/components/ui/use-toast';
import { useSavePreference, type PreferenceSave } from './api';
import {
	fromConfig,
	revertFailed,
	withPreference,
	type LayoutPreferences,
	type PreferenceKey,
} from './merge';

interface PreferencesContextValue {
	preferences: LayoutPreferences;
	setPreference: ( key: PreferenceKey, value: boolean ) => void;
}

const PreferencesContext = createContext< PreferencesContextValue | null >( null );

// Seeded from the localized config (no flash); each change applies at once and saves in the background.
export const LayoutPreferencesProvider = ( { children }: { children: ReactNode } ) => {
	const [ preferences, setPreferences ] = useState( () =>
		fromConfig( window.soloBooking?.preferences ),
	);
	const latest = useRef( preferences );
	latest.current = preferences;

	const onError = useCallback( ( { patch, previous }: PreferenceSave ) => {
		setPreferences( current => revertFailed( current, patch, previous ) );
		toast( {
			variant: 'destructive',
			title: __( "Couldn't save layout preference", 'solo-booking' ),
		} );
	}, [] );
	const { mutate } = useSavePreference( onError );

	const setPreference = useCallback(
		( key: PreferenceKey, value: boolean ) => {
			const previous = { [ key ]: latest.current[ key ] };
			setPreferences( current => withPreference( current, key, value ) );
			mutate( { patch: { [ key ]: value }, previous } );
		},
		[ mutate ],
	);

	const value = useMemo( () => ( { preferences, setPreference } ), [ preferences, setPreference ] );

	return <PreferencesContext.Provider value={ value }>{ children }</PreferencesContext.Provider>;
};

export const useLayoutPreferences = (): PreferencesContextValue => {
	const context = useContext( PreferencesContext );
	if ( ! context ) {
		throw new Error( 'useLayoutPreferences must be used inside LayoutPreferencesProvider' );
	}
	return context;
};
