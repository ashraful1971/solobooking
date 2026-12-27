import {
	QueryClient,
	useMutation,
	useQueries,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';
import { useMemo, useState, useEffect } from '@wordpress/element';
import { monthsInWindow, toRecords, localDate } from '../flow/slots';
import type { SlotRecord } from '../types';
import { cancelManaged, getManaged, getServices, getSlotMonth, RequestError } from './client';

export const visitorKeys = {
	services: [ 'visitor', 'services' ] as const,
	slots: ( serviceId: string ) => [ 'visitor', 'slots', serviceId ] as const,
	slotMonth: ( serviceId: string, month: string ) =>
		[ 'visitor', 'slots', serviceId, month ] as const,
	manage: ( token: string ) => [ 'visitor', 'manage', token ] as const,
};

export const createVisitorQueryClient = () =>
	new QueryClient( {
		defaultOptions: {
			queries: {
				retry: ( count, error ) =>
					count < 1 && ! ( error instanceof RequestError && error.status === 404 ),
				staleTime: 60_000,
				refetchOnWindowFocus: false,
			},
		},
	} );

export const useServices = () =>
	useQuery( { queryKey: visitorKeys.services, queryFn: getServices } );

export interface Availability {
	records: SlotRecord[];
	isLoading: boolean;
	isError: boolean;
	exhausted: boolean;
	retry: () => void;
}

/**
 * Business months from today to today + maxAdvance days, loaded in order until one has
 * slots, plus the following month so dates that shift across a month edge are complete.
 * @param serviceId  The chosen service, or null.
 * @param businessTz The business time zone.
 * @param maxAdvance Days ahead that can be booked.
 * @param focus      The date on screen: its month and the next one stay loaded.
 */
export function useAvailability(
	serviceId: string | null,
	businessTz: string,
	maxAdvance: number,
	focus: string | null,
): Availability {
	const months = useMemo(
		() => monthsInWindow( localDate( Date.now(), businessTz ), maxAdvance ),
		[ businessTz, maxAdvance ],
	);
	const [ wanted, setWanted ] = useState( 2 );

	useEffect( () => setWanted( 2 ), [ serviceId ] );

	useEffect( () => {
		const index = focus ? months.findIndex( month => month.key === focus.slice( 0, 7 ) ) : -1;
		if ( index >= 0 && index + 2 > wanted ) {
			setWanted( Math.min( months.length, index + 2 ) );
		}
	}, [ focus, months, wanted ] );

	const results = useQueries( {
		queries: months.slice( 0, wanted ).map( month => ( {
			queryKey: visitorKeys.slotMonth( serviceId ?? '', month.key ),
			queryFn: () => getSlotMonth( serviceId ?? '', month.year, month.month ),
			enabled: !! serviceId,
		} ) ),
	} );

	const settled = results.every( result => result.isSuccess );
	const records = useMemo(
		() => results.flatMap( result => ( result.data ? toRecords( result.data, businessTz ) : [] ) ),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[ results.map( result => result.dataUpdatedAt ).join(), businessTz ],
	);

	useEffect( () => {
		if ( settled && records.length === 0 && wanted < months.length ) {
			setWanted( count => count + 1 );
		}
	}, [ settled, records.length, wanted, months.length ] );

	return {
		records,
		isLoading: !! serviceId && results.some( result => result.isPending ),
		isError: results.some( result => result.isError ),
		exhausted: settled && wanted >= months.length,
		retry: () => results.forEach( result => result.isError && result.refetch() ),
	};
}

export const useManagedBooking = ( token: string ) =>
	useQuery( { queryKey: visitorKeys.manage( token ), queryFn: () => getManaged( token ) } );

export function useCancelBooking( token: string ) {
	const client = useQueryClient();
	return useMutation( {
		mutationFn: async () => {
			const result = await cancelManaged( token );
			if ( ! result.ok ) {
				throw new RequestError( result.status ?? 0, result.message );
			}
			return result.data;
		},
		onSuccess: data => {
			if ( data ) {
				client.setQueryData( visitorKeys.manage( token ), data );
			}
			client.invalidateQueries( { queryKey: [ 'visitor', 'slots' ] } );
		},
		onError: error => {
			if ( error instanceof RequestError && error.status === 422 ) {
				client.invalidateQueries( { queryKey: visitorKeys.manage( token ) } );
			}
		},
	} );
}
