import { type BookingType } from '@/types/api';
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { api } from '@/lib/api';

interface UseFetchBookingTypesReturn {
	isLoading: boolean;
	error: string | null;
	bookingTypes: BookingType[];
	invalidateState: () => void;
}

const useFetchBookingTypes = (): UseFetchBookingTypesReturn => {
	const [ tick, setTick ] = useState( 0 );
	const [ bookingTypes, setBookingTypes ] = useState< BookingType[] >( [] );
	const [ error, setError ] = useState< string | null >( null );
	const [ isLoading, setIsLoading ] = useState( true );

	useEffect( () => {
		const fetchData = async () => {
			setIsLoading( true );
			setError( null );
			try {
				const result = await api.get< { data: BookingType[] } >( 'all_booking_types' );
				setBookingTypes( result?.data ?? [] );
			} catch ( e ) {
				setError(
					e instanceof Error ? e.message : __( 'Could not load services.', 'solo-booking' ),
				);
			} finally {
				setIsLoading( false );
			}
		};

		fetchData();
	}, [ tick ] );

	return { isLoading, error, bookingTypes, invalidateState: () => setTick( t => t + 1 ) };
};

export default useFetchBookingTypes;
