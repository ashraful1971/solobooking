import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { __, _n, sprintf } from '@wordpress/i18n';
import { toast } from '@/components/ui/use-toast';
import { api, ApiError } from '@/lib/api';
import { downloadCsv } from '@/lib/download';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, ClientProfile, ClientsPage } from '@/types/api';
import { exportParams, listParams, type DirectoryQuery } from './lib/params';

const REFRESH_MS = 60_000;

export function useClients( query: DirectoryQuery & { page: number } ) {
	const params = listParams( query );
	return useQuery( {
		queryKey: [ ...queryKeys.clients, 'list', params.toString() ],
		queryFn: async () =>
			( await api.get< ApiResponse< ClientsPage > >( `clients?${ params }` ) ).data,
		placeholderData: keepPreviousData,
		// Last / next booking move as time passes; paused while the tab is hidden.
		refetchInterval: REFRESH_MS,
		refetchOnWindowFocus: true,
	} );
}

export function useClientProfile( email: string | null ) {
	return useQuery( {
		queryKey: [ ...queryKeys.clients, 'profile', ( email ?? '' ).toLowerCase() ],
		queryFn: async () =>
			(
				await api.get< ApiResponse< ClientProfile > >(
					`clients/profile?${ new URLSearchParams( { email: email ?? '' } ) }`,
				)
			).data,
		enabled: email !== null,
		retry: ( count, error ) => ! ( error instanceof ApiError && error.status === 404 ) && count < 1,
		refetchOnWindowFocus: true,
	} );
}

export function useExportClients() {
	return useMutation( {
		mutationFn: async ( query: DirectoryQuery ) =>
			(
				await api.get< ApiResponse< { filename: string; csv: string; count: number } > >(
					`clients/export?${ exportParams( query ) }`,
				)
			).data,
		// The error toast below is the only one (no global "Something went wrong").
		meta: { inlineError: true },
		onSuccess: ( { filename, csv, count } ) => {
			downloadCsv( filename, csv );
			toast( {
				title: sprintf(
					/* translators: %d: number of exported clients */
					_n( 'Exported %d client', 'Exported %d clients', count, 'solo-booking' ),
					count,
				),
			} );
		},
		onError: error =>
			toast( {
				variant: 'destructive',
				title: __( "Couldn't export clients", 'solo-booking' ),
				description: error.message,
			} ),
	} );
}
