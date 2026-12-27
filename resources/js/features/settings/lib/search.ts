import { __, sprintf } from '@wordpress/i18n';
import type { SettingsSection } from '../registry';

export interface SearchMatch {
	key: string;
	label: string;
	rank: number;
}

export interface SearchResult {
	section: SettingsSection;
	matches: SearchMatch[];
}

export interface WeekdayName {
	key: string;
	name: string;
}

export const normalize = ( text: string ): string =>
	text
		.trim()
		.toLocaleLowerCase()
		.replace( /[-_/]+/g, ' ' )
		.replace( /\s+/g, ' ' );

const rankOf = ( label: string, terms: string, query: string ): number => {
	if ( label === query ) {
		return 5;
	}
	if ( label.startsWith( query ) ) {
		return 4;
	}
	if ( label.includes( query ) ) {
		return 3;
	}
	return terms.includes( query ) ? 2 : 1;
};

/**
 * Every word must appear in the field label, its search words, or its section and group names.
 * Field names rank above search words; sections sort by their best match. A word of 3+ letters
 * that starts a weekday turns "Weekly hours" into that day's hours.
 * Reference: design-concepts/coast-v8/settings.js (matches, renderIndex).
 * @param sections
 * @param rawQuery
 * @param weekdays
 */
export const searchSettings = (
	sections: SettingsSection[],
	rawQuery: string,
	weekdays: WeekdayName[],
): SearchResult[] => {
	const query = normalize( rawQuery );
	if ( ! query ) {
		return [];
	}
	const words = query.split( ' ' );
	const day = weekdays.find( weekday =>
		words.some( word => word.length >= 3 && normalize( weekday.name ).startsWith( word ) ),
	);
	const dayNames = weekdays.map( weekday => weekday.name ).join( ' ' );

	return sections
		.map( section => {
			const context = normalize( `${ section.label } ${ section.group }` );
			const matches = section.fields
				.flatMap( ( field ): SearchMatch[] => {
					const label = normalize( field.label );
					const terms = normalize(
						field.key === 'availability' ? `${ field.terms } ${ dayNames }` : field.terms,
					);
					const haystack = `${ label } ${ terms } ${ context }`;
					if ( ! words.every( word => haystack.includes( word ) ) ) {
						return [];
					}
					const rank = rankOf( label, terms, query );
					if ( field.key === 'availability' && day ) {
						return [
							{
								key: `day-${ day.key }`,
								label: sprintf(
									/* translators: %s: weekday name */
									__( '%s hours', 'solo-booking' ),
									day.name,
								),
								rank,
							},
						];
					}
					return [ { key: field.key, label: field.label, rank } ];
				} )
				.sort( ( a, b ) => b.rank - a.rank );
			return { section, matches };
		} )
		.filter( result => result.matches.length > 0 )
		.sort( ( a, b ) => b.matches[ 0 ].rank - a.matches[ 0 ].rank );
};
