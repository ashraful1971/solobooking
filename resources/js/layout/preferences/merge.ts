export interface LayoutPreferences {
	statistics: boolean;
	coastal: boolean;
	section_icons: boolean;
	reduce_motion: boolean;
}

export type PreferenceKey = keyof LayoutPreferences;

export const DEFAULT_PREFERENCES: LayoutPreferences = {
	statistics: true,
	coastal: true,
	section_icons: true,
	reduce_motion: false,
};

/**
 * Known boolean keys from the localized config over the defaults; anything else is ignored.
 * @param raw
 */
export const fromConfig = (
	raw: Partial< Record< string, unknown > > | undefined,
): LayoutPreferences => {
	const merged = { ...DEFAULT_PREFERENCES };
	( Object.keys( DEFAULT_PREFERENCES ) as PreferenceKey[] ).forEach( key => {
		if ( typeof raw?.[ key ] === 'boolean' ) {
			merged[ key ] = raw[ key ] as boolean;
		}
	} );
	return merged;
};

export const withPreference = (
	preferences: LayoutPreferences,
	key: PreferenceKey,
	value: boolean,
): LayoutPreferences => ( { ...preferences, [ key ]: value } );

// Rolls a failed save back to its pre-toggle values, leaving any key the owner has
// changed again since (a later toggle owns that key now).
export const revertFailed = (
	current: LayoutPreferences,
	patch: Partial< LayoutPreferences >,
	previous: Partial< LayoutPreferences >,
): LayoutPreferences => {
	const next = { ...current };
	( Object.keys( patch ) as PreferenceKey[] ).forEach( key => {
		if ( current[ key ] === patch[ key ] && typeof previous[ key ] === 'boolean' ) {
			next[ key ] = previous[ key ] as boolean;
		}
	} );
	return next;
};
