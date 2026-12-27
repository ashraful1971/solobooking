import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
	type QueryClient,
} from '@tanstack/react-query';
import { __ } from '@wordpress/i18n';
import { toast } from '@/lib/toast';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, Booking } from '@/types/api';
import { isSlotConflict } from './lib/slots';

export interface CreateBookingPayload {
	booking_type_id: number;
	name: string;
	email: string;
	phone: string;
	description: string;
	answers: Record< string, string >;
	date: string;
	start_time: string;
	payment_status: 'paid' | 'unpaid';
	notify_customer: boolean;
}

export type UpdateBookingPayload = Omit<
	CreateBookingPayload,
	'payment_status' | 'notify_customer'
> & { id: number };

/**
 * Everything derived from bookings: lists, the week, details, open times, the dashboard,
 * clients, payments and the setup flags ("has bookings").
 * `deletedId` skips refetching the detail of a booking that no longer exists.
 * @param queryClient
 * @param deletedId
 */
export const invalidateBookingData = ( queryClient: QueryClient, deletedId?: number ) =>
	Promise.all(
		[
			queryKeys.bookings,
			queryKeys.slots,
			queryKeys.dashboard,
			queryKeys.clients,
			queryKeys.payments,
			queryKeys.setup,
		].map( queryKey =>
			queryClient.invalidateQueries( {
				queryKey,
				predicate: query =>
					deletedId === undefined ||
					! ( query.queryKey[ 1 ] === 'detail' && query.queryKey[ 2 ] === deletedId ),
			} ),
		),
	);

export function useBooking( id: number | null, placeholder?: Booking ) {
	return useQuery( {
		queryKey: queryKeys.bookingDetail( id ?? 0 ),
		queryFn: async () => ( await api.get< ApiResponse< Booking > >( `bookings/${ id }` ) ).data,
		enabled: id !== null,
		placeholderData: placeholder?.id === id ? placeholder : undefined,
	} );
}

export function useSlots( bookingTypeId: number, month: string, excludeId?: number ) {
	return useQuery( {
		queryKey: queryKeys.slotsMonth( bookingTypeId, month, excludeId ),
		queryFn: async () => {
			const params = new URLSearchParams( {
				booking_type_id: String( bookingTypeId ),
				month,
			} );
			if ( excludeId ) {
				params.set( 'exclude_booking_id', String( excludeId ) );
			}
			return (
				await api.get< ApiResponse< Record< string, string[] > > >( `admin/slots?${ params }` )
			).data;
		},
		enabled: bookingTypeId > 0 && month.length === 7,
		placeholderData: keepPreviousData,
	} );
}

interface NextDateArgs {
	bookingTypeId: number;
	after: string;
	excludeId?: number;
}

/** The next date with an open time, asked for on demand ("Next available day"). */
export function useNextAvailableDate() {
	const queryClient = useQueryClient();
	return useMutation( {
		mutationFn: ( { bookingTypeId, after, excludeId }: NextDateArgs ) =>
			queryClient.fetchQuery( {
				queryKey: queryKeys.slotsNext( bookingTypeId, after, excludeId ),
				queryFn: async () => {
					const params = new URLSearchParams( {
						booking_type_id: String( bookingTypeId ),
						after,
					} );
					if ( excludeId ) {
						params.set( 'exclude_booking_id', String( excludeId ) );
					}
					return (
						await api.get< ApiResponse< { date: string | null } > >(
							`admin/slots/next?${ params }`,
						)
					).data.date;
				},
			} ),
	} );
}

// A just-taken time only makes the open times stale; any other failure changes nothing.
const onWriteError = ( queryClient: QueryClient ) => ( error: Error ) =>
	isSlotConflict( error )
		? queryClient.invalidateQueries( { queryKey: queryKeys.slots } )
		: undefined;

export function useCreateBooking() {
	const queryClient = useQueryClient();
	return useMutation( {
		// The dialogs show failures inline.
		meta: { inlineError: true },
		mutationFn: async ( payload: CreateBookingPayload ) =>
			( await api.post< ApiResponse< Booking > >( 'bookings', payload ) ).data,
		onSuccess: async () => {
			await invalidateBookingData( queryClient );
			toast( { title: __( 'Booking added', 'solo-booking' ) } );
		},
		onError: onWriteError( queryClient ),
	} );
}

export function useUpdateBooking() {
	const queryClient = useQueryClient();
	return useMutation( {
		// The dialogs show failures inline.
		meta: { inlineError: true },
		mutationFn: async ( { id, ...payload }: UpdateBookingPayload ) =>
			( await api.put< ApiResponse< Booking > >( `bookings/${ id }`, payload ) ).data,
		onSuccess: async () => {
			await invalidateBookingData( queryClient );
			toast( { title: __( 'Changes saved', 'solo-booking' ) } );
		},
		onError: onWriteError( queryClient ),
	} );
}

// The dedicated endpoint runs the status guard and the cancellation email.
export function useCancelBooking() {
	const queryClient = useQueryClient();
	return useMutation( {
		// The dialogs show failures inline.
		meta: { inlineError: true },
		mutationFn: ( id: number ) => api.patch( `bookings/${ id }/cancel` ),
		onSuccess: async () => {
			await invalidateBookingData( queryClient );
			toast( { title: __( 'Booking cancelled', 'solo-booking' ) } );
		},
	} );
}

export function useDeleteBooking() {
	const queryClient = useQueryClient();
	return useMutation( {
		// The dialogs show failures inline.
		meta: { inlineError: true },
		mutationFn: ( id: number ) => api.delete( `bookings/${ id }` ),
		onSuccess: async ( _res, id ) => {
			await invalidateBookingData( queryClient, id );
			toast( { title: __( 'Booking deleted', 'solo-booking' ) } );
		},
	} );
}

export function useMarkPaid() {
	const queryClient = useQueryClient();
	return useMutation( {
		// The dialogs show failures inline.
		meta: { inlineError: true },
		mutationFn: async ( id: number ) =>
			( await api.post< ApiResponse< Booking > >( `bookings/${ id }/mark_paid` ) ).data,
		onSuccess: async () => {
			await invalidateBookingData( queryClient );
			toast( { title: __( 'Cash payment recorded', 'solo-booking' ) } );
		},
	} );
}

export function useRecordBalance() {
	const queryClient = useQueryClient();
	return useMutation( {
		// The dialogs show failures inline.
		meta: { inlineError: true },
		mutationFn: async ( id: number ) =>
			( await api.post< ApiResponse< Booking > >( `bookings/${ id }/balance` ) ).data,
		onSuccess: async () => {
			await invalidateBookingData( queryClient );
			toast( { title: __( 'Balance recorded', 'solo-booking' ) } );
		},
	} );
}
