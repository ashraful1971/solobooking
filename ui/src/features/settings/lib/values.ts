import { DEFAULT_FORM_DESIGN, isFormDesign, type FormDesign } from '@/lib/formDesigns';
import {
	DAY_END,
	DAY_KEYS,
	clockToMinutes,
	emptyWeek,
	minutesToClock,
	sameWeek,
	type Range,
	type WeeklyHours,
} from './hours';
import { EMAIL_KINDS, type EmailKind, type EmailPart } from './templates';

export type EmailKey = `email_${ EmailKind }_${ EmailPart }`;
export type TimezoneMode = 'business' | 'customer';

interface BaseValues {
	name: string;
	business_name: string;
	bio: string;
	admin_email: string;
	business_timezone: string;
	currency: string;
	accept_cash: boolean;
	notif_new_booking: boolean;
	allow_customer_cancel: boolean;
	availability: WeeklyHours;
	min_notice: string;
	max_advance: string;
	buffer_after: string;
	reminder_hours: string;
	cancel_cutoff_hours: string;
	form_design: FormDesign;
	timezone_mode: TimezoneMode;
	success_message: string;
	redirect_url: string;
	reply_to_email: string;
}

/** The options this screen edits, typed. Stripe keys are deliberately not part of it. */
export type SettingsValues = BaseValues & Record< EmailKey, string >;
export type ValueKey = keyof SettingsValues;

export const EMAIL_KEYS = EMAIL_KINDS.flatMap( kind => [
	`email_${ kind }_subject`,
	`email_${ kind }_message`,
] ) as EmailKey[];

const TEXT_KEYS = [
	'name',
	'business_name',
	'bio',
	'admin_email',
	'success_message',
	'redirect_url',
	'reply_to_email',
	...EMAIL_KEYS,
] as const;

const NUMBER_DEFAULTS = {
	min_notice: '1',
	max_advance: '30',
	buffer_after: '0',
	reminder_hours: '24',
	cancel_cutoff_hours: '24',
} as const;

export const VALUE_KEYS: ValueKey[] = [
	...TEXT_KEYS,
	'business_timezone',
	'currency',
	'accept_cash',
	'notif_new_booking',
	'allow_customer_cancel',
	'availability',
	...( Object.keys( NUMBER_DEFAULTS ) as ( keyof typeof NUMBER_DEFAULTS )[] ),
	'form_design',
	'timezone_mode',
];

const isValueKey = ( key: string ): key is ValueKey => ( VALUE_KEYS as string[] ).includes( key );

/** Same fallback as SlotService::defaultAvailability when the option is missing or unreadable. */
const serverDefaultWeek = (): WeeklyHours => {
	const week = emptyWeek();
	for ( const day of DAY_KEYS ) {
		week[ day ] = [ [ 540, 1260 ] ];
	}
	return week;
};

export const parseAvailability = ( stored: string | undefined ): WeeklyHours => {
	let parsed: unknown;
	try {
		parsed = JSON.parse( stored ?? '' );
	} catch {
		return serverDefaultWeek();
	}
	if ( ! parsed || typeof parsed !== 'object' || Array.isArray( parsed ) ) {
		return serverDefaultWeek();
	}
	const week = emptyWeek();
	for ( const day of DAY_KEYS ) {
		const ranges = ( parsed as Record< string, unknown > )[ day ];
		if ( ! Array.isArray( ranges ) ) {
			continue;
		}
		for ( const range of ranges ) {
			const start = clockToMinutes( String( range?.start ?? '' ) );
			const end = clockToMinutes( String( range?.end ?? '' ) );
			if ( start !== null && end !== null ) {
				week[ day ].push( [ start, end ] );
			}
		}
	}
	return week;
};

const endClock = ( minutes: number ) =>
	minutes >= DAY_END ? '23:59:59' : `${ minutesToClock( minutes ) }:00`;

export const serializeAvailability = ( week: WeeklyHours ): string =>
	JSON.stringify(
		Object.fromEntries(
			DAY_KEYS.map( day => [
				day,
				[ ...week[ day ] ]
					.sort( ( a, b ) => a[ 0 ] - b[ 0 ] )
					.map( ( [ start, end ]: Range ) => ( {
						start: `${ minutesToClock( start ) }:00`,
						end: endClock( end ),
					} ) ),
			] ),
		),
	);

export const fromServer = ( rows: Record< string, string > ): SettingsValues => {
	const text = Object.fromEntries( TEXT_KEYS.map( key => [ key, rows[ key ] ?? '' ] ) ) as Record<
		( typeof TEXT_KEYS )[ number ],
		string
	>;
	const numbers = Object.fromEntries(
		Object.entries( NUMBER_DEFAULTS ).map( ( [ key, fallback ] ) => [
			key,
			rows[ key ] || fallback,
		] ),
	) as Record< keyof typeof NUMBER_DEFAULTS, string >;

	return {
		...text,
		...numbers,
		business_timezone: rows.business_timezone || 'UTC',
		currency: rows.currency || 'USD',
		accept_cash: rows.accept_cash !== '0',
		notif_new_booking: rows.notif_new_booking !== 'false',
		allow_customer_cancel: rows.allow_customer_cancel !== '0',
		availability: parseAvailability( rows.availability ),
		form_design: isFormDesign( rows.form_design ) ? rows.form_design : DEFAULT_FORM_DESIGN,
		timezone_mode: rows.timezone_mode === 'customer' ? 'customer' : 'business',
	};
};

const serverValue = < K extends ValueKey >( key: K, value: SettingsValues[ K ] ): string => {
	switch ( key ) {
		case 'accept_cash':
		case 'allow_customer_cancel':
			return value ? '1' : '0';
		case 'notif_new_booking':
			return value ? 'true' : 'false';
		case 'availability':
			return serializeAvailability( value as WeeklyHours );
		case 'name':
		case 'business_name':
		case 'admin_email':
		case 'reply_to_email':
		case 'redirect_url':
			return String( value ).trim();
		default:
			return String( value );
	}
};

/**
 * The given keys in the formats the server stores. Only keys of SettingsValues can be emitted,
 * so secrets can never leave through the draft.
 * @param values
 * @param keys
 */
export const toServer = (
	values: SettingsValues,
	keys: readonly string[],
): Record< string, string > =>
	Object.fromEntries(
		keys.filter( isValueKey ).map( key => [ key, serverValue( key, values[ key ] ) ] ),
	);

export const equalValue = < K extends ValueKey >(
	key: K,
	a: SettingsValues[ K ],
	b: SettingsValues[ K ],
): boolean => ( key === 'availability' ? sameWeek( a as WeeklyHours, b as WeeklyHours ) : a === b );
