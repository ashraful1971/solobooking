import { __, sprintf } from '@wordpress/i18n';
import { sectionOfKey, type SectionId } from '../registry';
import { scheduleError, type DayKey, type HoursError } from './hours';
import type { RedirectMode } from './draft';
import type { SettingsValues, ValueKey } from './values';

export interface ValidationIssue {
	key: string;
	section: SectionId;
	message: string;
	/** Element id of the control to focus. */
	target: string;
}

// The browser's type="email" rule, plus a dot in the domain as WordPress' is_email() requires.
const EMAIL =
	/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export const isEmail = ( value: string ): boolean => EMAIL.test( value.trim() );

export const siteHost = ( siteUrl: string | undefined ): string => {
	try {
		return new URL( siteUrl ?? '' ).hostname;
	} catch {
		return window.location.hostname;
	}
};

export const isSiteLink = ( value: string, host: string ): boolean => {
	let url: URL;
	try {
		url = new URL( value.trim() );
	} catch {
		return false;
	}
	return (
		( url.protocol === 'http:' || url.protocol === 'https:' ) &&
		url.hostname === host &&
		! url.username &&
		! url.password
	);
};

export const hoursSlotId = ( error: Pick< HoursError, 'day' | 'index' | 'edge' > ) =>
	`slot-${ error.day }-${ error.index }-${ error.edge }`;

/**
 * The message for one field, or null. Name and contact email are only required once edited,
 * so a profile that was never filled cannot block saving hours from the setup flow.
 * @param key
 * @param values
 * @param host
 */
export const fieldError = ( key: string, values: SettingsValues, host: string ): string | null => {
	switch ( key ) {
		case 'name':
			return values.name.trim() ? null : __( 'Please complete this field.', 'solo-booking' );
		case 'admin_email':
			if ( ! values.admin_email.trim() ) {
				return __( 'Please complete this field.', 'solo-booking' );
			}
			return isEmail( values.admin_email )
				? null
				: __( 'Enter a valid email address.', 'solo-booking' );
		case 'reply_to_email':
			return ! values.reply_to_email.trim() || isEmail( values.reply_to_email )
				? null
				: __( 'Enter a valid email address.', 'solo-booking' );
		case 'redirect_url':
			return isSiteLink( values.redirect_url, host )
				? null
				: sprintf(
						/* translators: %s: the site's host name, e.g. example.com */
						__( 'Enter a full link on %s, including https://', 'solo-booking' ),
						host,
				  );
	}
	return null;
};

/**
 * The first problem in the draft, in the order the owner meets them. Only edited values are
 * checked: the server validates only what is sent.
 * @param values
 * @param changed
 * @param state
 * @param state.redirectMode
 * @param state.redirectModeChanged
 * @param state.host
 * @param state.weekOrder
 */
export const validateDraft = (
	values: SettingsValues,
	changed: readonly ValueKey[],
	state: {
		redirectMode: RedirectMode;
		redirectModeChanged: boolean;
		host: string;
		weekOrder: readonly DayKey[];
	},
): ValidationIssue | null => {
	for ( const key of [ 'name', 'admin_email', 'reply_to_email' ] as const ) {
		const message = changed.includes( key ) ? fieldError( key, values, state.host ) : null;
		if ( message ) {
			return { key, section: sectionOfKey( key )!, message, target: key };
		}
	}
	if ( changed.includes( 'availability' ) ) {
		const error = scheduleError( values.availability, state.weekOrder );
		if ( error ) {
			return {
				key: 'availability',
				section: 'availability',
				message: error.message,
				target: hoursSlotId( error ),
			};
		}
	}
	if (
		state.redirectMode === 'redirect' &&
		( changed.includes( 'redirect_url' ) || state.redirectModeChanged )
	) {
		const message = fieldError( 'redirect_url', values, state.host );
		if ( message ) {
			return { key: 'redirect_url', section: 'booking-form', message, target: 'redirect_url' };
		}
	}
	return null;
};
