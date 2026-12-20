import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { toast } from '@/components/ui/use-toast';
import type { ApiResponse, Booking, PaginatedResponse } from '@/types/api';

export interface NewBookingValues {
	booking_type_id: number;
	name: string;
	email: string;
	phone: string;
	description: string;
	date: string;
	start_time: string;
	payment_status: 'paid' | 'unpaid';
	notify_customer: boolean;
}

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

function filterParams( { status, search }: Pick< BookingFilters, 'status' | 'search' > ) {
	const params = new URLSearchParams();
	if ( status !== 'all' ) {
		params.set( 'status', status );
	}
	if ( search ) {
		params.set( 'search', search );
	}
	return params;
}

export function useBookings( { page, status, search }: BookingFilters ) {
	return useQuery( {
		queryKey: [ ...queryKeys.bookings, { page, status, search } ],
		queryFn: async () => {
			const params = filterParams( { status, search } );
			params.set( 'page', String( page ) );
			return (
				await api.get< ApiResponse< PaginatedResponse< Booking > > >( `bookings?${ params }` )
			).data;
		},
		placeholderData: keepPreviousData,
	} );
}

function downloadCsv( filename: string, csv: string ) {
	const url = URL.createObjectURL( new Blob( [ csv ], { type: 'text/csv;charset=utf-8' } ) );
	const link = document.createElement( 'a' );
	link.href = url;
	link.download = filename;
	link.click();
	setTimeout( () => URL.revokeObjectURL( url ), 0 );
}

export function useExportBookings() {
	return useMutation( {
		mutationFn: async ( filters: Pick< BookingFilters, 'status' | 'search' > ) => {
			return (
				await api.get< ApiResponse< { filename: string; csv: string } > >(
					`bookings/export?${ filterParams( filters ) }`,
				)
			).data;
		},
		onSuccess: ( { filename, csv } ) => downloadCsv( filename, csv ),
	} );
}

export const slotsMonth = ( month: Date ): string =>
	`${ month.getFullYear() }-${ String( month.getMonth() + 1 ).padStart( 2, '0' ) }`;

export function useSlots( bookingTypeId: number, month: Date ) {
	return useQuery( {
		queryKey: [ ...queryKeys.slots, bookingTypeId, month.getFullYear(), month.getMonth() ],
		queryFn: async () => {
			const params = new URLSearchParams( {
				booking_type_id: String( bookingTypeId ),
				month: slotsMonth( month ),
			} );
			return (
				await api.get< ApiResponse< Record< string, string[] > > >( `admin/slots?${ params }` )
			).data;
		},
	} );
}

// A booking change moves revenue, counts, client totals and available slots, and
// a cancel can trigger a refund row — refresh everything derived from bookings.
function useInvalidateBookings() {
	const queryClient = useQueryClient();
	return () =>
		Promise.all(
			[
				queryKeys.bookings,
				queryKeys.clients,
				queryKeys.dashboard,
				queryKeys.payments,
				queryKeys.slots,
				queryKeys.setup,
			].map( queryKey => queryClient.invalidateQueries( { queryKey } ) ),
		);
}

export function useCreateBooking() {
	const queryClient = useQueryClient();
	const invalidate = useInvalidateBookings();
	return useMutation( {
		mutationFn: ( booking: NewBookingValues ) =>
			api.post< ApiResponse< Booking > >( 'bookings', booking ),
		onSuccess: async () => {
			await invalidate();
			toast( { title: __( 'Booking added', 'solo-booking' ) } );
		},
		onError: () => queryClient.invalidateQueries( { queryKey: queryKeys.slots } ),
	} );
}

export function useMarkPaid() {
	const invalidate = useInvalidateBookings();
	return useMutation( {
		mutationFn: ( id: number ) =>
			api.post< ApiResponse< Booking > >( `bookings/${ id }/mark_paid` ),
		onSuccess: async () => {
			await invalidate();
			toast( { title: __( 'Marked as paid', 'solo-booking' ) } );
		},
	} );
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
