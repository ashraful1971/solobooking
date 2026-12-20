import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, BookingType, BookingTypeList, ServiceStatus } from '@/types/api';
import type { ServicePayload } from './lib/draft';

export interface ServiceListParams {
	status: ServiceStatus;
	search: string;
	page: number;
	perPage: number;
}

/**
 * Newest first, filtered and counted by the server.
 * @param root0
 * @param root0.status
 * @param root0.search
 * @param root0.page
 * @param root0.perPage
 */
export function useServiceList( { status, search, page, perPage }: ServiceListParams ) {
	const query = new URLSearchParams( {
		status,
		sort: 'created',
		direction: 'desc',
		page: String( page ),
		per_page: String( perPage ),
	} );
	if ( search ) {
		query.set( 'search', search );
	}
	return useQuery( {
		queryKey: [ ...queryKeys.bookingTypes, 'list', { status, search, page, perPage } ],
		queryFn: async () =>
			( await api.get< ApiResponse< BookingTypeList > >( `booking_types?${ query }` ) ).data,
		placeholderData: keepPreviousData,
	} );
}

/**
 * The active services in the order the visitor form lists them (oldest first).
 * @param enabled
 */
export function useServicePreview( enabled: boolean ) {
	return useQuery( {
		queryKey: [ ...queryKeys.bookingTypes, 'preview' ],
		queryFn: async () =>
			(
				await api.get< ApiResponse< BookingTypeList > >(
					'booking_types?status=active&sort=created&direction=asc&per_page=100',
				)
			).data,
		enabled,
		staleTime: 0,
	} );
}

// Bookings embed the type name; setup, the dashboard and slots depend on what is offered.
function useInvalidateTypes() {
	const queryClient = useQueryClient();
	return () =>
		Promise.all(
			[
				queryKeys.bookingTypes,
				queryKeys.bookings,
				queryKeys.dashboard,
				queryKeys.setup,
				queryKeys.slots,
			].map( queryKey => queryClient.invalidateQueries( { queryKey } ) ),
		);
}

export function useSaveBookingType() {
	const invalidate = useInvalidateTypes();
	return useMutation( {
		mutationFn: ( { id, payload }: { id?: number; payload: ServicePayload } ) =>
			id
				? api.put< ApiResponse< BookingType > >( `booking_types/${ id }`, payload )
				: api.post< ApiResponse< BookingType > >( 'booking_types', payload ),
		onSuccess: invalidate,
	} );
}

export function useDeleteBookingType() {
	const invalidate = useInvalidateTypes();
	return useMutation( {
		mutationFn: ( id: number ) =>
			api.delete< ApiResponse< { archived: boolean } > >( `booking_types/${ id }` ),
		onSuccess: invalidate,
	} );
}
