import { sectionOfKey, type SectionId } from '../registry';
import { equalValue, VALUE_KEYS, type SettingsValues, type ValueKey } from './values';

export type RedirectMode = 'message' | 'redirect';
export type ExceptionType = 'block' | 'open';

/** A date entry staged in the draft, in business-local minutes (end 1440 = all day). */
export interface PendingException {
	tempId: string;
	type: ExceptionType;
	date: string;
	start: number;
	end: number;
	title: string;
}

export interface Draft {
	/** Overrides of the saved snapshot only. */
	values: Partial< SettingsValues >;
	redirectMode?: RedirectMode;
	creates: PendingException[];
	/** Saved exception ids to remove. */
	deletes: number[];
	/** Field key or `exception:<tempId>` → message. */
	errors: Record< string, string >;
}

export const EMPTY_DRAFT: Draft = { values: {}, creates: [], deletes: [], errors: {} };

export type DraftAction =
	| { type: 'set'; key: ValueKey; value: SettingsValues[ ValueKey ]; saved: SettingsValues }
	| { type: 'redirectMode'; mode: RedirectMode }
	| { type: 'stageCreate'; entry: PendingException }
	| { type: 'removeCreate'; tempId: string }
	| { type: 'stageDelete'; id: number }
	| { type: 'setErrors'; errors: Record< string, string > }
	| { type: 'clearError'; key: string }
	| { type: 'optionsSaved'; sent: Partial< SettingsValues > }
	| { type: 'created'; tempId: string }
	| { type: 'deleted'; id: number }
	| { type: 'discard' };

const without = < T extends object >( record: T, key: string ): T => {
	const next = { ...record };
	delete next[ key as keyof T ];
	return next;
};

export const draftReducer = ( draft: Draft, action: DraftAction ): Draft => {
	switch ( action.type ) {
		case 'set': {
			const { key, value, saved } = action;
			const values = equalValue( key, value, saved[ key ] )
				? without( draft.values, key )
				: { ...draft.values, [ key ]: value };
			return { ...draft, values };
		}
		case 'redirectMode':
			return { ...draft, redirectMode: action.mode };
		case 'stageCreate':
			return { ...draft, creates: [ ...draft.creates, action.entry ] };
		case 'removeCreate':
		case 'created':
			return {
				...draft,
				creates: draft.creates.filter( entry => entry.tempId !== action.tempId ),
				errors: without( draft.errors, `exception:${ action.tempId }` ),
			};
		case 'stageDelete':
		case 'deleted':
			return draft.deletes.includes( action.id ) === ( action.type === 'stageDelete' )
				? draft
				: {
						...draft,
						deletes:
							action.type === 'stageDelete'
								? [ ...draft.deletes, action.id ]
								: draft.deletes.filter( id => id !== action.id ),
				  };
		case 'setErrors':
			return { ...draft, errors: { ...draft.errors, ...action.errors } };
		case 'clearError':
			return action.key in draft.errors
				? { ...draft, errors: without( draft.errors, action.key ) }
				: draft;
		case 'optionsSaved': {
			// A value edited again while the request was in flight stays in the draft.
			let values = draft.values;
			let errors = draft.errors;
			for ( const key of Object.keys( action.sent ) as ValueKey[] ) {
				if (
					key in values &&
					equalValue( key, values[ key ] as never, action.sent[ key ] as never )
				) {
					values = without( values, key );
					errors = without( errors, key );
				}
			}
			return { ...draft, values, errors, redirectMode: undefined };
		}
		case 'discard':
			return EMPTY_DRAFT;
	}
	return draft;
};

export const currentValues = ( draft: Draft, saved: SettingsValues ): SettingsValues => ( {
	...saved,
	...draft.values,
} );

export const savedRedirectMode = ( saved: SettingsValues ): RedirectMode =>
	saved.redirect_url ? 'redirect' : 'message';

export const currentRedirectMode = ( draft: Draft, saved: SettingsValues ): RedirectMode =>
	draft.redirectMode ?? savedRedirectMode( saved );

/**
 * Keys whose draft value differs from the saved snapshot (which may have been refetched).
 * @param draft
 * @param saved
 */
export const changedKeys = ( draft: Draft, saved: SettingsValues ): ValueKey[] =>
	VALUE_KEYS.filter(
		key =>
			key in draft.values &&
			! equalValue( key, draft.values[ key ] as never, saved[ key ] as never ),
	);

export const changedSections = ( draft: Draft, saved: SettingsValues ): Set< SectionId > => {
	const result = new Set< SectionId >();
	for ( const key of changedKeys( draft, saved ) ) {
		const section = sectionOfKey( key );
		if ( section ) {
			result.add( section );
		}
	}
	if ( draft.creates.length || draft.deletes.length ) {
		result.add( 'availability' );
	}
	if ( currentRedirectMode( draft, saved ) !== savedRedirectMode( saved ) ) {
		result.add( 'booking-form' );
	}
	return result;
};
