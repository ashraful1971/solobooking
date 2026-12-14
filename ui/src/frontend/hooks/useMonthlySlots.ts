import { useEffect, useState } from '@wordpress/element';
import { getConfig, type SlotsByDate } from '../types';
import { restUrl } from '../../lib/restUrl';

interface Result {
	slots: SlotsByDate;
	isLoading: boolean;
	hasError: boolean;
}

export default function useMonthlySlots( serviceId: string, month: Date, refreshKey = 0 ): Result {
	const [ slots, setSlots ] = useState< SlotsByDate >( {} );
	const [ isLoading, setIsLoading ] = useState( true );
	const [ hasError, setHasError ] = useState( false );
	const monthNumber = month.getMonth() + 1;
	const year = month.getFullYear();

	useEffect( () => {
		let cancelled = false;
		setIsLoading( true );
		setHasError( false );
		fetch(
			restUrl(
				getConfig().rest_url,
				`bookings/slots?month=${ monthNumber }&year=${ year }&type=${ serviceId }`,
			),
		)
			.then( response => ( response.ok ? response.json() : Promise.reject( response ) ) )
			.then( json => ! cancelled && setSlots( json?.data ?? {} ) )
			.catch( () => {
				if ( ! cancelled ) {
					setSlots( {} );
					setHasError( true );
				}
			} )
			.finally( () => ! cancelled && setIsLoading( false ) );
		return () => {
			cancelled = true;
		};
	}, [ serviceId, monthNumber, year, refreshKey ] );

	return { slots, isLoading, hasError };
}
