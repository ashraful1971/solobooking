import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { toast } from '@/components/ui/use-toast';
import type { ApiResponse, EmailDefaults, ScheduleException, Settings } from '@/types/api';

interface OptionsResponse extends ApiResponse< { name: string; value: string }[] > {
	has_stripe_secret?: boolean;
	has_stripe_webhook_secret?: boolean;
	payments_blocked?: boolean;
	email_defaults?: EmailDefaults;
}

export function useSettings() {
	return useQuery( {
		queryKey: queryKeys.options,
		queryFn: async () => {
			const res = await api.get< OptionsResponse >( 'options' );
			const settings: Settings = {};
			( res.data ?? [] ).forEach( option => {
				settings[ option.name ] = option.value;
			} );
			return {
				settings,
				hasStripeSecret: Boolean( res.has_stripe_secret ),
				hasStripeWebhookSecret: Boolean( res.has_stripe_webhook_secret ),
				paymentsBlocked: Boolean( res.payments_blocked ),
				emailDefaults: res.email_defaults,
			};
		},
	} );
}

export function useSaveSettings() {
	const queryClient = useQueryClient();
	return useMutation( {
		mutationFn: ( settings: Record< string, unknown > ) =>
			api.post< ApiResponse< unknown > >( 'options', settings ),
		onSuccess: async res => {
			await Promise.all( [
				queryClient.invalidateQueries( { queryKey: queryKeys.options } ),
				queryClient.invalidateQueries( { queryKey: queryKeys.dashboard } ),
				queryClient.invalidateQueries( { queryKey: queryKeys.setup } ),
			] );
			toast( {
				title: __( 'Saved', 'solo-booking' ),
				description: res.message ?? __( 'Settings updated.', 'solo-booking' ),
			} );
		},
	} );
}

export function useScheduleExceptions() {
	return useQuery( {
		queryKey: queryKeys.scheduleExceptions,
		queryFn: async () =>
			( await api.get< ApiResponse< ScheduleException[] > >( 'schedule_exceptions' ) ).data ?? [],
	} );
}

// Exceptions change which slots exist, so cached slot lists are stale too.
function useInvalidateExceptions() {
	const queryClient = useQueryClient();
	return () =>
		Promise.all(
			[ queryKeys.scheduleExceptions, queryKeys.slots, queryKeys.dashboardCalendars ].map(
				queryKey => queryClient.invalidateQueries( { queryKey } ),
			),
		);
}

export function useAddScheduleException() {
	const invalidate = useInvalidateExceptions();
	return useMutation( {
		mutationFn: ( payload: Record< string, unknown > ) =>
			api.post( 'schedule_exceptions', payload ),
		onSuccess: async () => {
			await invalidate();
			toast( { title: __( 'Saved', 'solo-booking' ) } );
		},
	} );
}

export function useDeleteScheduleException() {
	const invalidate = useInvalidateExceptions();
	return useMutation( {
		mutationFn: ( id: number ) => api.delete( `schedule_exceptions/${ id }` ),
		onSuccess: invalidate,
	} );
}
