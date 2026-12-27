import { __ } from '@wordpress/i18n';

export const EMAIL_KINDS = [ 'confirmation', 'reminder', 'reschedule', 'cancellation' ] as const;
export type EmailKind = ( typeof EMAIL_KINDS )[ number ];
export type EmailPart = 'subject' | 'message';
export type EmailDefaults = Record< EmailKind, Record< EmailPart, string > >;

export const SUBJECT_MAX = 200;
export const MESSAGE_MAX = 2000;

export const isEmailKind = ( value: unknown ): value is EmailKind =>
	typeof value === 'string' && ( EMAIL_KINDS as readonly string[] ).includes( value );

export const emailKey = ( kind: EmailKind, part: EmailPart ) =>
	`email_${ kind }_${ part }` as const;

export const emailKindLabel = ( kind: EmailKind ): string =>
	( {
		confirmation: __( 'Booking confirmation', 'solo-booking' ),
		reminder: __( 'Reminder', 'solo-booking' ),
		reschedule: __( 'Rescheduled booking', 'solo-booking' ),
		cancellation: __( 'Cancellation', 'solo-booking' ),
	} )[ kind ];

export const placeholderLabel = ( name: string ): string =>
	( {
		customer_name: __( 'Customer name', 'solo-booking' ),
		service: __( 'Service', 'solo-booking' ),
		business_name: __( 'Business name', 'solo-booking' ),
		date_time: __( 'Date & time', 'solo-booking' ),
	} )[ name ] ?? name;

/**
 * Only overrides are stored: the field shows the default text when there is none.
 * @param override
 * @param fallback
 */
export const editableValue = ( override: string, fallback: string ): string => override || fallback;

/**
 * What a typed value stores: '' when it is blank or the default text.
 * @param value
 * @param fallback
 */
export const overrideFor = ( value: string, fallback: string ): string =>
	value === fallback || value.trim() === '' ? '' : value;

export interface Insertion {
	value: string;
	caret: number;
}

/**
 * Insert `{token}` at the selection, with a space when it would touch a word. Null when the
 * result would exceed `max`.
 * @param value
 * @param selection
 * @param selection.start
 * @param selection.end
 * @param token
 * @param max
 */
export const insertToken = (
	value: string,
	selection: { start: number; end: number },
	token: string,
	max: number,
): Insertion | null => {
	const before = value.slice( 0, selection.start );
	const text = `${ /\S$/.test( before ) ? ' ' : '' }{${ token }}`;
	const next = before + text + value.slice( selection.end );
	if ( next.length > max ) {
		return null;
	}
	return { value: next, caret: before.length + text.length };
};

/**
 * Replace known `{name}` placeholders; any other braces stay as typed.
 * @param text
 * @param values
 */
export const fillPlaceholders = ( text: string, values: Record< string, string > ): string =>
	text.replace( /\{([a-z_]+)\}/g, ( match, name: string ) =>
		Object.prototype.hasOwnProperty.call( values, name ) ? values[ name ] : match,
	);
