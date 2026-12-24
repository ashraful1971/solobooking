import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiResponse } from '@/types/api';
import type { LayoutPreferences } from './merge';

export interface PreferenceSave {
	patch: Partial< LayoutPreferences >;
	/** Each patched key's value before the toggle, to roll back to. */
	previous: Partial< LayoutPreferences >;
}

// onError runs for every failed save (not just the latest), so overlapping saves each roll back.
export const useSavePreference = ( onError: ( save: PreferenceSave ) => void ) =>
	useMutation( {
		mutationFn: async ( { patch }: PreferenceSave ) =>
			( await api.post< ApiResponse< LayoutPreferences > >( 'preferences', patch ) ).data,
		onError: ( _error, save ) => onError( save ),
	} );
