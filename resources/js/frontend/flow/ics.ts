interface IcsInput {
	id: number | string;
	host: string;
	service: string;
	business: string;
	startUtc: string;
	endUtc: string;
	now: Date;
}

const stamp = ( value: string | Date ) =>
	new Date( value )
		.toISOString()
		.replace( /[-:]/g, '' )
		.replace( /\.\d{3}/, '' );

export const escapeText = ( value: string ) =>
	value
		.replace( /\\/g, '\\\\' )
		.replace( /;/g, '\\;' )
		.replace( /,/g, '\\,' )
		.replace( /\r?\n/g, '\\n' );

function octets( char: string ): number {
	const code = char.codePointAt( 0 ) ?? 0;
	if ( code < 0x80 ) {
		return 1;
	}
	if ( code < 0x800 ) {
		return 2;
	}
	return code < 0x10000 ? 3 : 4;
}

/**
 * RFC 5545 line folding: at most 75 octets per line, continuation lines start with a space.
 * @param line
 */
export function fold( line: string ): string {
	const out: string[] = [];
	let current = '';
	let size = 0;
	for ( const char of line ) {
		const bytes = octets( char );
		const limit = out.length ? 74 : 75;
		if ( size + bytes > limit ) {
			out.push( current );
			current = '';
			size = 0;
		}
		current += char;
		size += bytes;
	}
	out.push( current );
	return out.join( '\r\n ' );
}

export function buildIcs( input: IcsInput ): string {
	const summary = `${ input.service } with ${ input.business }`;
	return (
		[
			'BEGIN:VCALENDAR',
			'VERSION:2.0',
			'PRODID:-//Solo Booking//Booking//EN',
			'CALSCALE:GREGORIAN',
			'BEGIN:VEVENT',
			`UID:booking-${ input.id }@${ input.host }`,
			`DTSTAMP:${ stamp( input.now ) }`,
			`DTSTART:${ stamp( input.startUtc ) }`,
			`DTEND:${ stamp( input.endUtc ) }`,
			`SUMMARY:${ escapeText( summary ) }`,
			'END:VEVENT',
			'END:VCALENDAR',
		]
			.map( fold )
			.join( '\r\n' ) + '\r\n'
	);
}
