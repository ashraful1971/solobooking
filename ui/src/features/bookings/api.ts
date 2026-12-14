import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { toast } from '@/components/ui/use-toast';
import type { ApiResponse, Booking, PaginatedResponse } from '@/types/api';

export type BookingFormValues = Partial< Booking > & {
	id: number;
	date?: string;
	start_time?: string;
};

export interface BookingFilters {
	page: number;
	status: string;
	search: string;
}

export function useBookings( { page, status, search }: BookingFilters ) {
	return useQuery( {
		queryKey: [ ...queryKeys.bookings, { page, status, search } ],
		queryFn: async () => {
			const params = new URLSearchParams( { page: String( page ) } );
			if ( status !== 'all' ) {
				params.set( 'status', status );
			}
			if ( search ) {
				params.set( 'search', search );
			}
			return (
				await api.get< ApiResponse< PaginatedResponse< Booking > > >( `bookings?${ params }` )
			).data;
		},
		placeholderData: keepPreviousData,
	} );
}

export function useSlots( bookingTypeId: number, month: Date ) {
	return useQuery( {
		queryKey: [ ...queryKeys.slots, bookingTypeId, month.getFullYear(), month.getMonth() ],
		queryFn: async () => {
			const params = new URLSearchParams( {
				month: String( month.getMonth() + 1 ),
				year: String( month.getFullYear() ),
				type: String( bookingTypeId ),
			} );
			return (
				await api.get< ApiResponse< Record< string, string[] > > >( `bookings/slots?${ params }` )
			).data;
		},
	} );
}

// A booking change moves revenue, counts and available slots, and a cancel can
// trigger a refund row — refresh everything derived from bookings.
function useInvalidateBookings() {
	const queryClient = useQueryClient();
	return () =>
		Promise.all(
			[ queryKeys.bookings, queryKeys.dashboard, queryKeys.payments, queryKeys.slots ].map(
				queryKey => queryClient.invalidateQueries( { queryKey } ),
			),
		);
}

export function useUpdateBooking() {
	const invalidate = useInvalidateBookings();
	return useMutation( {
		mutationFn: ( { id, ...booking }: BookingFormValues ) =>
			api.put< ApiResponse< unknown > >( `bookings/${ id }`, booking ),
		onSuccess: async res => {
			await invalidate();
			toast( { title: __( 'Saved', 'solo-booking' ), description: res.message } );
		},
	} );
}

// Cancelling must use the dedicated endpoint so the status guard and the
// cancellation email/hook run; a plain PUT with a status would skip both.
export function useCancelBooking() {
	const invalidate = useInvalidateBookings();
	return useMutation( {
		mutationFn: ( id: number ) => api.patch( `bookings/${ id }/cancel` ),
		onSuccess: async () => {
			await invalidate();
			toast( { title: __( 'Booking cancelled', 'solo-booking' ) } );
		},
	} );
}

export function useDeleteBooking() {
	const invalidate = useInvalidateBookings();
	return useMutation( {
		mutationFn: ( id: number ) => api.delete< ApiResponse< unknown > >( `bookings/${ id }` ),
		onSuccess: async res => {
			await invalidate();
			toast( { title: __( 'Deleted', 'solo-booking' ), description: res.message } );
		},
	} );
}
