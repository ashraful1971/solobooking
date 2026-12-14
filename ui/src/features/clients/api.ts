import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, Booking, Client, PaginatedResponse } from '@/types/api';

export function useClients( { page, search }: { page: number; search: string } ) {
	return useQuery( {
		queryKey: [ ...queryKeys.clients, { page, search } ],
		queryFn: async () => {
			const params = new URLSearchParams( { page: String( page ) } );
			if ( search ) {
				params.set( 'search', search );
			}
			return (
				await api.get< ApiResponse< PaginatedResponse< Client > > >( `clients?${ params }` )
			).data;
		},
		placeholderData: keepPreviousData,
	} );
}

export function useClientBookings( email: string ) {
	return useQuery( {
		queryKey: [ ...queryKeys.clients, 'bookings', email ],
		queryFn: async () =>
			(
				await api.get< ApiResponse< Booking[] > >(
					`clients/bookings?${ new URLSearchParams( { email } ) }`,
				)
			).data,
	} );
}
