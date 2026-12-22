import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { setCurrency } from '@/lib/money';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, ScheduleException } from '@/types/api';
import type { Draft, DraftAction, PendingException } from './lib/draft';
import { saveDraft, type SaveApi } from './lib/save';
import { emptyStripeStatus, type StripeStatus } from './stripe/lib/stripeStatus';
import { EMAIL_KINDS, type EmailDefaults } from './lib/templates';
import { fromServer, serializeAvailability, type SettingsValues } from './lib/values';

interface OptionsResponse extends ApiResponse< { name: string; value: string }[] > {
	stripe?: StripeStatus;
	payments_blocked?: boolean;
	email_defaults?: EmailDefaults;
	email_placeholders?: string[];
}

export interface SettingsSnapshot {
	values: SettingsValues;
	stripe: StripeStatus;
	emailDefaults: EmailDefaults;
	placeholders: string[];
}

const emptyDefaults = (): EmailDefaults =>
	Object.fromEntries(
		EMAIL_KINDS.map( kind => [ kind, { subject: '', message: '' } ] ),
	) as EmailDefaults;

export const useSettings = () =>
	useQuery( {
		queryKey: queryKeys.options,
		queryFn: async (): Promise< SettingsSnapshot > => {
			const res = await api.get< OptionsResponse >( 'options' );
			const rows = Object.fromEntries(
				( res.data ?? [] ).map( row => [ row.name, row.value ?? '' ] ),
			);
			return {
				values: fromServer( rows ),
				stripe: res.stripe ?? emptyStripeStatus(),
				emailDefaults: res.email_defaults ?? emptyDefaults(),
				placeholders: res.email_placeholders ?? [],
			};
		},
	} );

export const useScheduleExceptions = () =>
	useQuery( {
		queryKey: queryKeys.scheduleExceptions,
		queryFn: async () =>
			( await api.get< ApiResponse< ScheduleException[] > >( 'schedule_exceptions' ) ).data ?? [],
	} );

/**
 * Saves a draft (options, then dates). Each step is reported to the draft as soon as the
 * saved data it depends on has been refetched, so the screen never shows stale values.
 */
export const useSaveDraft = () => {
	const queryClient = useQueryClient();
	const invalidate = ( keys: readonly ( readonly string[] )[] ) =>
		Promise.all( keys.map( queryKey => queryClient.invalidateQueries( { queryKey } ) ) );

	const saveApi: SaveApi = {
		saveOptions: async payload => {
			await api.post( 'options', payload );
			if ( payload.currency ) {
				setCurrency( String( payload.currency ) );
			}
			await Promise.all( [
				queryClient.refetchQueries( { queryKey: queryKeys.options } ),
				invalidate( [ queryKeys.slots, queryKeys.setup, queryKeys.dashboard ] ),
			] );
		},
		createException: async payload => {
			await api.post( 'schedule_exceptions', payload );
			await queryClient.refetchQueries( { queryKey: queryKeys.scheduleExceptions } );
		},
		deleteException: async id => {
			try {
				await api.delete( `schedule_exceptions/${ id }` );
			} finally {
				await queryClient.refetchQueries( { queryKey: queryKeys.scheduleExceptions } );
			}
		},
	};

	return useMutation( {
		mutationFn: async ( input: {
			draft: Draft;
			saved: SettingsValues;
			report: ( action: DraftAction ) => void;
		} ) => {
			const outcome = await saveDraft( input.draft, input.saved, saveApi, input.report );
			if ( input.draft.creates.length || input.draft.deletes.length ) {
				await invalidate( [ queryKeys.slots, queryKeys.dashboard, queryKeys.setup ] );
			}
			return outcome;
		},
		meta: { inlineError: true },
	} );
};

export interface HoursPreviewInput {
	availability: SettingsValues[ 'availability' ];
	creates: PendingException[];
	deletes: number[];
	dates: string[];
}

const clock = ( minutes: number ) =>
	`${ String( Math.floor( minutes / 60 ) ).padStart( 2, '0' ) }:${ String( minutes % 60 ).padStart(
		2,
		'0',
	) }`;

/**
 * Draft hours projected by the server's BusinessHours (custom hours replace, time off subtracts).
 * @param input
 */
export const useHoursPreview = ( input: HoursPreviewInput | null ) =>
	useQuery( {
		queryKey: [ ...queryKeys.scheduleExceptions, 'preview', input ],
		enabled: input !== null,
		staleTime: 0,
		queryFn: async () => {
			const body = input!;
			const res = await api.post<
				ApiResponse< Record< string, { start: string; end: string }[] > >
			>( 'hours_preview', {
				availability: JSON.parse( serializeAvailability( body.availability ) ),
				creates: body.creates.map( entry => ( {
					type: entry.type,
					date: entry.date,
					start: clock( entry.start ),
					end: clock( entry.end ),
				} ) ),
				deletes: body.deletes,
				dates: body.dates,
			} );
			return res.data;
		},
	} );
