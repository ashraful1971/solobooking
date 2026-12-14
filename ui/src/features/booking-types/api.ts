import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { toast } from '@/components/ui/use-toast';
import type { ApiResponse, BookingType, PaginatedResponse } from '@/types/api';

export function useBookingTypes( page: number ) {
	return useQuery( {
		queryKey: [ ...queryKeys.bookingTypes, 'page', page ],
		queryFn: async () =>
			(
				await api.get< ApiResponse< PaginatedResponse< BookingType > > >(
					`booking_types?page=${ page }`,
				)
			).data,
		placeholderData: keepPreviousData,
	} );
}

// Bookings embed the type name, so they go stale whenever a type changes.
function useInvalidateTypes() {
	const queryClient = useQueryClient();
	return () =>
		Promise.all( [
			queryClient.invalidateQueries( { queryKey: queryKeys.bookingTypes } ),
			queryClient.invalidateQueries( { queryKey: queryKeys.bookings } ),
		] );
}

export function useSaveBookingType() {
	const invalidate = useInvalidateTypes();
	return useMutation( {
		mutationFn: ( type: Partial< BookingType > ) =>
			type.id
				? api.put< ApiResponse< unknown > >( `booking_types/${ type.id }`, type )
				: api.post< ApiResponse< unknown > >( 'booking_types', type ),
		onSuccess: async res => {
			await invalidate();
			toast( { title: __( 'Saved', 'solo-booking' ), description: res.message } );
		},
	} );
}

export function useToggleBookingType() {
	const invalidate = useInvalidateTypes();
	return useMutation( {
		mutationFn: ( type: BookingType ) =>
			api.put( `booking_types/${ type.id }`, {
				...type,
				active: Number( type.active ?? 1 ) ? 0 : 1,
			} ),
		onSuccess: invalidate,
	} );
}

export function useDeleteBookingType() {
	const invalidate = useInvalidateTypes();
	return useMutation( {
		mutationFn: ( id: number ) => api.delete< ApiResponse< unknown > >( `booking_types/${ id }` ),
		onSuccess: async res => {
			await invalidate();
			toast( { title: __( 'Deleted', 'solo-booking' ), description: res.message } );
		},
	} );
}
