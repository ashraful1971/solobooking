import { useEffect, useState } from '@wordpress/element';
import { getConfig, type ServiceOption } from '../types';
import { restUrl } from '../../lib/restUrl';

interface Result {
	services: ServiceOption[];
	isLoading: boolean;
	hasError: boolean;
}

export default function useFetchBookingTypes(): Result {
	const [ services, setServices ] = useState< ServiceOption[] >( [] );
	const [ isLoading, setIsLoading ] = useState( true );
	const [ hasError, setHasError ] = useState( false );

	useEffect( () => {
		fetch( restUrl( getConfig().rest_url, 'all_booking_types' ) )
			.then( response => ( response.ok ? response.json() : Promise.reject( response ) ) )
			.then( json => setServices( Array.isArray( json?.data ) ? json.data : [] ) )
			.catch( () => setHasError( true ) )
			.finally( () => setIsLoading( false ) );
	}, [] );

	return { services, isLoading, hasError };
}
