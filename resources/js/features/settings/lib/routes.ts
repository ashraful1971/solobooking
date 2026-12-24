import { isSectionId, type SectionId } from '../registry';
import { isEmailKind } from './templates';
import type { RedirectMode } from './draft';

export type AvailabilityTab = 'weekly' | 'time-off';

export interface SettingsLocation {
	section: SectionId;
	part?: string;
}

export const DEFAULT_SECTION: SectionId = 'profile';

const LEGACY_TABS: Record< string, SectionId > = {
	profile: 'profile',
	availability: 'availability',
	payments: 'payments',
	notifications: 'notifications',
	'booking-form': 'booking-form',
};

/**
 * The route the screen should show; null when the URL is already canonical.
 * @param section
 * @param part
 */
export const parseSettingsPath = ( section?: string, part?: string ): SettingsLocation | null =>
	isSectionId( section ) ? { section, part } : null;

export const settingsPath = ( section: SectionId, part?: string ): string =>
	`/settings/${ section }${ part ? `/${ part }` : '' }`;

/**
 * Old `?tab=` (and the dashboard's `?section=`) links, keeping every other query parameter.
 * @param search
 */
export const legacyTabToPath = ( search: string ): string => {
	const params = new URLSearchParams( search );
	const tab = params.get( 'tab' ) ?? params.get( 'section' ) ?? '';
	params.delete( 'tab' );
	params.delete( 'section' );
	const section = LEGACY_TABS[ tab ] ?? ( isSectionId( tab ) ? tab : DEFAULT_SECTION );
	const query = params.toString();
	return `${ settingsPath( section ) }${ query ? `?${ query }` : '' }`;
};

export const availabilityTab = ( part?: string ): AvailabilityTab =>
	part === 'time-off' ? 'time-off' : 'weekly';

export interface NavigationTarget {
	section: SectionId;
	part?: string;
	/** The control to focus (an element id); none = the section heading. */
	target?: string;
}

/**
 * Where a search result or a validation error lands. Reference: settings.js (navigate).
 * @param section
 * @param key
 * @param state
 * @param state.allowCancel
 * @param state.redirectMode
 */
export const targetPart = (
	section: SectionId,
	key: string,
	state: { allowCancel: boolean; redirectMode: RedirectMode },
): NavigationTarget => {
	if ( key === 'exceptions' ) {
		return { section, part: 'time-off', target: 'exceptions' };
	}
	const email = /^email_([a-z]+)_(subject|message)$/.exec( key );
	if ( email && isEmailKind( email[ 1 ] ) ) {
		return { section, part: email[ 1 ], target: key };
	}
	if ( key === 'cancel_cutoff_hours' && ! state.allowCancel ) {
		return { section, target: 'allow_customer_cancel' };
	}
	if ( key === 'redirect_url' && state.redirectMode !== 'redirect' ) {
		return { section, target: 'use-redirect' };
	}
	if ( key === 'success_message' && state.redirectMode === 'redirect' ) {
		return { section, target: 'use-message' };
	}
	return { section, target: key || undefined };
};
