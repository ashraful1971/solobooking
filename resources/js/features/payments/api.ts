import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { __, _n, sprintf } from '@wordpress/i18n';
import { toast } from '@/components/ui/use-toast';
import { api } from '@/lib/api';
import { downloadCsv } from '@/lib/download';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, PaymentList, PaymentSummary } from '@/types/api';

const query = ( params: Record< string, string > ) => new URLSearchParams( params ).toString();

export function usePayments( params: Record< string, string > ) {
	return useQuery( {
		queryKey: [ ...queryKeys.payments, 'list', params ],
		queryFn: async () =>
			( await api.get< ApiResponse< PaymentList > >( `payments?${ query( params ) }` ) ).data,
		placeholderData: keepPreviousData,
	} );
}

export function usePaymentSummary( params: Record< string, string > ) {
	return useQuery( {
		queryKey: [ ...queryKeys.payments, 'summary', params ],
		queryFn: async () =>
			( await api.get< ApiResponse< PaymentSummary > >( `payments/summary?${ query( params ) }` ) )
				.data,
		placeholderData: keepPreviousData,
	} );
}

export function useExportPayments() {
	return useMutation( {
		meta: { inlineError: true },
		mutationFn: async ( params: Record< string, string > ) =>
			(
				await api.get< ApiResponse< { filename: string; csv: string; count: number } > >(
					`payments/export?${ query( params ) }`,
				)
			).data,
		onSuccess: ( { filename, csv, count } ) => {
			downloadCsv( filename, csv );
			toast( {
				title: sprintf(
					/* translators: %d: number of exported payments */
					_n( 'Exported %d payment', 'Exported %d payments', count, 'solo-booking' ),
					count,
				),
			} );
		},
		onError: () =>
			toast( {
				variant: 'destructive',
				title: __( "Couldn't export payments. Try again.", 'solo-booking' ),
			} ),
	} );
}
