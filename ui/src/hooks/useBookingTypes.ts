import { useQuery } from '@tanstack/react-query';
import { __, sprintf } from '@wordpress/i18n';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, Booking, BookingType, PaginatedResponse } from '@/types/api';

async function fetchAllServices(): Promise< BookingType[] > {
	const services: BookingType[] = [];
	let page = 1;
	let hasMore = true;
	while ( hasMore ) {
		const { data } = await api.get< ApiResponse< PaginatedResponse< BookingType > > >(
			`booking_types?page=${ page }`,
		);
		services.push( ...data.results );
		hasMore = data.has_more === true;
		page += 1;
	}
	return services;
}

export function useAllBookingTypes() {
	return useQuery( {
		queryKey: [ ...queryKeys.bookingTypes, 'all' ],
		queryFn: fetchAllServices,
	} );
}

// The bookings list doesn't embed the type name, so resolve it from the types list.
export function useBookingTypeName() {
	const { data: types = [] } = useAllBookingTypes();
	return ( booking: Pick< Booking, 'booking_type' | 'booking_type_id' > ): string =>
		booking.booking_type?.name ??
		types.find( type => type.id === booking.booking_type_id )?.name ??
		sprintf(
			/* translators: %d: service id, shown when the service's name can't be resolved */
			__( 'Service #%d', 'solo-booking' ),
			booking.booking_type_id,
		);
}
