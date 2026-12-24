import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, BookingType, PaginatedResponse } from '@/types/api';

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
