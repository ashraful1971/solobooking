import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { __, _n, sprintf } from '@wordpress/i18n';
import { toast } from '@/components/ui/use-toast';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, BookingView, BookingsPage, WeekSchedule } from '@/types/api';

export const PER_PAGE = 6;

export interface ListFilters {
	view: BookingView;
	search: string;
	serviceId: number | null;
	status: string;
}

export interface ListParams extends ListFilters {
	date: string | null;
	page: number;
	locate: number | null;
}

function filterParams( {
	view,
	search,
	serviceId,
	status,
	date,
}: Omit< ListParams, 'page' | 'locate' > ) {
	const params: Record< string, string > = { view };
	if ( search ) {
		params.search = search;
	}
	if ( serviceId ) {
		params.booking_type_id = String( serviceId );
	}
	if ( status ) {
		params.status = status;
	}
	if ( date ) {
		params.date = date;
	}
	return params;
}

export function useBookingsList( params: ListParams ) {
	const query: Record< string, string > = {
		...filterParams( params ),
		page: String( params.page ),
		per_page: String( PER_PAGE ),
	};
	if ( params.locate ) {
		query.locate = String( params.locate );
	}
	return useQuery( {
		queryKey: queryKeys.bookingsList( query ),
		queryFn: async () =>
			(
				await api.get< ApiResponse< BookingsPage > >( `bookings?${ new URLSearchParams( query ) }` )
			).data,
		placeholderData: keepPreviousData,
		refetchOnWindowFocus: true,
	} );
}

export function useWeekSchedule( from: string, to: string ) {
	return useQuery( {
		queryKey: queryKeys.bookingsSchedule( from, to ),
		queryFn: async () =>
			(
				await api.get< ApiResponse< WeekSchedule > >(
					`bookings/schedule?${ new URLSearchParams( { from, to } ) }`,
				)
			).data,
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
		mutationFn: async ( filters: Omit< ListParams, 'page' | 'locate' > ) =>
			(
				await api.get< ApiResponse< { filename: string; csv: string; count: number } > >(
					`bookings/export?${ new URLSearchParams( filterParams( filters ) ) }`,
				)
			).data,
		onSuccess: ( { filename, csv, count } ) => {
			downloadCsv( filename, csv );
			toast( {
				title: sprintf(
					/* translators: %d: number of exported bookings */
					_n( 'Exported %d booking', 'Exported %d bookings', count, 'solo-booking' ),
					count,
				),
			} );
		},
		onError: error =>
			toast( {
				variant: 'destructive',
				title: __( "Couldn't export bookings", 'solo-booking' ),
				description: error.message,
			} ),
	} );
}
