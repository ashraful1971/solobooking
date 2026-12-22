import { __, sprintf } from '@wordpress/i18n';

export function firstName( ownerName: string | undefined ): string {
	return ( ownerName ?? '' ).trim().split( /\s+/ )[ 0 ] ?? '';
}

/**
 * Coast heading: "Book with Maya", or "Book an appointment" without an owner name.
 * @param ownerName
 */
export function bookHeading( ownerName: string | undefined ): string {
	const name = firstName( ownerName );
	return name
		? sprintf(
				/* translators: %s: the owner's first name */
				__( 'Book with %s', 'solo-booking' ),
				name,
		  )
		: __( 'Book an appointment', 'solo-booking' );
}

/**
 * The Coast heading split around the name, so the name can start its own line.
 * @param ownerName
 */
export function bookHeadingParts( ownerName: string | undefined ): [ string, string, string ] {
	const name = firstName( ownerName );
	if ( ! name ) {
		return [ bookHeading( ownerName ), '', '' ];
	}
	const marker = '\u0000';
	/* translators: %s: the owner's first name */
	const [ before, after = '' ] = sprintf( __( 'Book with %s', 'solo-booking' ), marker ).split(
		marker,
	);
	return [ before.trimEnd(), name, after ];
}
