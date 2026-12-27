import { ApiError } from '@/lib/api';
import {
	changedKeys,
	currentValues,
	type Draft,
	type DraftAction,
	type PendingException,
} from './draft';
import { minutesToClock } from './hours';
import { toServer, type SettingsValues } from './values';

export interface SaveApi {
	/** Stores the options; resolves once the saved snapshot reflects them. */
	saveOptions: ( payload: Record< string, string > ) => Promise< void >;
	createException: ( payload: Record< string, string > ) => Promise< void >;
	deleteException: ( id: number ) => Promise< void >;
}

export type SaveOutcome =
	| { kind: 'saved' }
	/** Options (if any) were stored; some date changes are still in the draft. */
	| { kind: 'partial'; remaining: number; message: string }
	| { kind: 'failed'; message: string }
	/** The server rejected fields: errors were reported into the draft. */
	| { kind: 'invalid'; errors: Record< string, string > };

/** A save the owner has to try again. */
export type SaveFailure = Extract< SaveOutcome, { kind: 'failed' | 'partial' } >;

const endClock = ( minutes: number ) =>
	minutes >= 1440 ? '23:59:00' : `${ minutesToClock( minutes ) }:00`;

export const exceptionPayload = ( entry: PendingException ): Record< string, string > => {
	const allDay = entry.start === 0 && entry.end >= 1440;
	return {
		type: entry.type,
		date: entry.date,
		...( entry.title ? { title: entry.title } : {} ),
		...( allDay
			? {}
			: { start_time: `${ minutesToClock( entry.start ) }:00`, end_time: endClock( entry.end ) } ),
	};
};

const messageOf = ( error: unknown ) =>
	error instanceof Error ? error.message : String( error );

/**
 * Options first (a time-zone change must be stored before dates resolve to UTC), then date
 * entries one by one. Every success is reported at once, so a retry only sends what is left.
 * @param draft
 * @param saved
 * @param api
 * @param report
 */
export const saveDraft = async (
	draft: Draft,
	saved: SettingsValues,
	api: SaveApi,
	report: ( action: DraftAction ) => void,
): Promise< SaveOutcome > => {
	const keys = changedKeys( draft, saved );
	if ( keys.length ) {
		const values = currentValues( draft, saved );
		try {
			await api.saveOptions( toServer( values, keys ) );
		} catch ( error ) {
			if (
				error instanceof ApiError &&
				error.status === 422 &&
				Object.keys( error.errors ).length
			) {
				report( { type: 'setErrors', errors: error.errors } );
				return { kind: 'invalid', errors: error.errors };
			}
			return { kind: 'failed', message: messageOf( error ) };
		}
		report( {
			type: 'optionsSaved',
			sent: Object.fromEntries( keys.map( key => [ key, values[ key ] ] ) ),
		} );
	}

	const creates = [ ...draft.creates ].sort(
		( a, b ) => a.date.localeCompare( b.date ) || a.start - b.start,
	);
	let remaining = creates.length + draft.deletes.length;
	let message = '';
	let stored = keys.length > 0;
	const stop = ( error: unknown ): SaveOutcome =>
		stored
			? { kind: 'partial', remaining, message: messageOf( error ) }
			: { kind: 'failed', message: messageOf( error ) };

	for ( const entry of creates ) {
		try {
			await api.createException( exceptionPayload( entry ) );
			report( { type: 'created', tempId: entry.tempId } );
			remaining--;
			stored = true;
		} catch ( error ) {
			message = messageOf( error );
			if ( error instanceof ApiError && error.status === 422 ) {
				report( { type: 'setErrors', errors: { [ `exception:${ entry.tempId }` ]: message } } );
				continue;
			}
			return stop( error );
		}
	}

	for ( const id of draft.deletes ) {
		try {
			await api.deleteException( id );
		} catch ( error ) {
			if ( ! ( error instanceof ApiError && error.status === 404 ) ) {
				return stop( error );
			}
		}
		report( { type: 'deleted', id } );
		remaining--;
		stored = true;
	}

	return remaining ? { kind: 'partial', remaining, message } : { kind: 'saved' };
};
