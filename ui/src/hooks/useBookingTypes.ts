import { useQuery } from '@tanstack/react-query';
import { __, sprintf } from '@wordpress/i18n';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiResponse, Booking, BookingType } from '@/types/api';

export function useAllBookingTypes() {
	return useQuery( {
		queryKey: [ ...queryKeys.bookingTypes, 'all' ],
		queryFn: async () =>
			( await api.get< ApiResponse< BookingType[] > >( 'all_booking_types' ) ).data,
	} );
}

// The bookings list doesn't embed the type name, so resolve it from the types list.
export function useBookingTypeName() {
	const { data: types = [] } = useAllBookingTypes();
	return ( booking: Pick< Booking, 'booking_type' | 'booking_type_id' > ): string =>
		booking.booking_type ??
		types.find( type => Number( type.id ) === Number( booking.booking_type_id ) )?.name ??
		sprintf(
			/* translators: %d: booking type id, shown when the type's name can't be resolved */
			__( 'Type #%d', 'solo-booking' ),
			booking.booking_type_id,
		);
}
