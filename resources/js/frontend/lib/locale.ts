export function getLocale(): string {
	const lang = document.documentElement.lang || navigator.language || 'en-US';
	try {
		return Intl.getCanonicalLocales( lang.replace( '_', '-' ) )[ 0 ];
	} catch {
		return 'en-US';
	}
}

// Intl accepts IANA names; WordPress may also hand us a fixed offset like "+05:30".
export function safeTimeZone( timeZone: string ): string {
	try {
		new Intl.DateTimeFormat( 'en-US', { timeZone } );
		return timeZone;
	} catch {
		return 'UTC';
	}
}
