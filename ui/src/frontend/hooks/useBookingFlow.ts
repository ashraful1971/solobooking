import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useReducer, useRef } from '@wordpress/element';
import { getManaged, refreshNonce, submitBooking } from '../api/client';
import { useAvailability, useServices, visitorKeys } from '../api/queries';
import type { VisitorConfig } from '../config';
import { offeredMethods, paymentBlocked } from '../flow/billing';
import { initialState, reducer, selectedService } from '../flow/machine';
import { waitForApproval } from '../flow/reconcile';
import { groupByLocalDate, remapDate } from '../flow/slots';
import { firstInvalid, validateDetails } from '../flow/validation';
import { customerTimeZone } from '../lib/timezone';
import type { FieldKey, PaymentChoice, SlotRecord } from '../types';

interface Options {
	config: VisitorConfig;
	opensOnFirstService: boolean;
	zone: string;
	hour12: boolean;
	sleep?: ( ms: number ) => Promise< void >;
	navigate?: ( url: string ) => void;
}

const goTo = ( url: string ) => {
	window.location.href = url;
};

export function useBookingFlow( {
	config,
	opensOnFirstService,
	zone,
	hour12,
	sleep,
	navigate = goTo,
}: Options ) {
	const [ state, dispatch ] = useReducer(
		reducer,
		{ opensOnFirstService, available: config.methods, zone, hour12 },
		initialState,
	);
	const client = useQueryClient();
	const services = useServices();
	const latch = useRef( false );
	const service = selectedService( state );

	useEffect( () => {
		refreshNonce();
	}, [] );

	useEffect( () => {
		if ( state.step !== 'loading' ) {
			return;
		}
		if ( services.isSuccess ) {
			dispatch( { type: 'SERVICES_LOADED', services: services.data } );
		} else if ( services.isError ) {
			dispatch( { type: 'SERVICES_FAILED' } );
		}
	}, [ state.step, services.isSuccess, services.isError, services.data ] );

	const availability = useAvailability(
		service ? state.serviceId : null,
		config.businessTz,
		config.maxAdvance,
		state.date,
	);
	const byDate = useMemo(
		() => groupByLocalDate( availability.records, state.zone ),
		[ availability.records, state.zone ],
	);
	const dates = useMemo( () => [ ...byDate.keys() ], [ byDate ] );
	const datesKey = dates.join();

	useEffect( () => {
		if ( ! state.serviceId || availability.isLoading || availability.isError ) {
			return;
		}
		if ( dates.length || availability.exhausted ) {
			dispatch( { type: 'AVAILABILITY', dates } );
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [
		state.serviceId,
		datesKey,
		availability.isLoading,
		availability.isError,
		availability.exhausted,
	] );

	const methods: PaymentChoice[] = service ? offeredMethods( service, config.methods ) : [];
	const blocked = service ? paymentBlocked( service, config.methods ) : false;

	const retryServices = useCallback( () => {
		dispatch( { type: 'RETRY' } );
		services.refetch();
	}, [ services ] );

	const setZone = ( next: string ) => {
		const previous: SlotRecord | undefined = state.date
			? byDate.get( state.date )?.[ 0 ]
			: undefined;
		const date = remapDate( previous, groupByLocalDate( availability.records, next ), next );
		dispatch( { type: 'SET_ZONE', zone: next, date } );
	};

	const invalidateSlots = () => {
		if ( state.serviceId ) {
			client.invalidateQueries( { queryKey: visitorKeys.slots( state.serviceId ) } );
		}
	};

	/** Resolves to the first invalid field when the details do not validate. */
	const submit = async (): Promise< FieldKey | undefined > => {
		if ( latch.current || ! service || ! state.slot ) {
			return undefined;
		}
		const errors = validateDetails( state.fields );
		const invalid = firstInvalid( errors );
		if ( invalid ) {
			dispatch( { type: 'INVALID', errors } );
			return invalid;
		}
		latch.current = true;
		dispatch( { type: 'SUBMIT' } );
		const result = await submitBooking( {
			booking_type_id: String( service.id ),
			date: state.slot.businessDate,
			start_time: state.slot.startTime,
			...state.fields,
			payment_method: methods.length ? state.method : '',
			customer_tz: customerTimeZone(),
		} );
		latch.current = false;
		if ( ! result.ok ) {
			if ( result.status === 409 || result.status === 422 ) {
				invalidateSlots();
			}
			// A 422 slot_unavailable is a time that stopped being offered: same recovery as a 409.
			if ( result.status === 409 || result.code === 'slot_unavailable' ) {
				dispatch( { type: 'CONFLICT' } );
			} else if ( result.status === 422 && result.message ) {
				dispatch( { type: 'REJECTED', message: result.message } );
			} else {
				dispatch( { type: 'SUBMIT_FAILED', message: result.message } );
			}
			return undefined;
		}
		invalidateSlots();
		const booked = result.data!;
		if ( booked.status === 'approved' && ! booked.client_secret && config.redirectUrl ) {
			navigate( config.redirectUrl );
			return undefined;
		}
		dispatch( { type: 'BOOKED', result: booked } );
		return undefined;
	};

	const paid = async () => {
		const token = state.booking?.manage_token ?? '';
		dispatch( { type: 'PAID' } );
		const status = await waitForApproval(
			async () =>
				(
					await client.fetchQuery( {
						queryKey: visitorKeys.manage( token ),
						queryFn: () => getManaged( token ),
						staleTime: 0,
					} )
				).status,
			{ sleep },
		);
		if ( status === 'approved' && config.redirectUrl ) {
			navigate( config.redirectUrl );
			return;
		}
		dispatch( { type: 'RECONCILED', status } );
	};

	return {
		state,
		dispatch,
		service,
		methods,
		blocked,
		byDate,
		dates,
		availability,
		retryServices,
		setZone,
		submit,
		paid,
	};
}

export type BookingFlow = ReturnType< typeof useBookingFlow >;
