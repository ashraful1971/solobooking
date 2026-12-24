const FALLBACK_TIMEZONES = [
	'America/New_York',
	'America/Chicago',
	'America/Denver',
	'America/Los_Angeles',
	'America/Sao_Paulo',
	'Europe/London',
	'Europe/Paris',
	'Europe/Berlin',
	'Asia/Dubai',
	'Asia/Kolkata',
	'Asia/Singapore',
	'Asia/Tokyo',
	'Australia/Sydney',
	'Pacific/Auckland',
];

const OFFSET_PATTERN = /^[+-]\d{2}:\d{2}$/;

const supportedZones = (): string[] => {
	try {
		const intl = Intl as typeof Intl & { supportedValuesOf?: ( key: string ) => string[] };
		const zones = intl.supportedValuesOf?.( 'timeZone' );
		return zones && zones.length ? zones : FALLBACK_TIMEZONES;
	} catch {
		return FALLBACK_TIMEZONES;
	}
};

export const timezoneLabel = ( zone: string ): string =>
	OFFSET_PATTERN.test( zone ) ? `UTC${ zone }` : zone.replace( /_/g, ' ' ).replace( /\//g, ' / ' );

/**
 * UTC first, then the stored zone (kept even when it is a fixed offset), then the rest.
 * @param stored
 */
export const timezoneOptions = ( stored: string ): { value: string; label: string }[] => {
	const listed = supportedZones().filter( zone => zone !== 'UTC' );
	const extra = stored && stored !== 'UTC' && ! listed.includes( stored ) ? [ stored ] : [];
	return [ 'UTC', ...extra, ...listed ].map( zone => ( {
		value: zone,
		label: timezoneLabel( zone ),
	} ) );
};
