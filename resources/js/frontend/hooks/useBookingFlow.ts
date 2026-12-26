import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useReducer, useRef } from '@wordpress/element';
import { abandonPayment, refreshNonce, submitBooking, syncPayment } from '../api/client';
import { useAvailability, useServices, visitorKeys } from '../api/queries';
import type { VisitorConfig } from '../config';
import { offeredMethods, paymentBlocked } from '../flow/billing';
import { initialState, reducer, selectedService } from '../flow/machine';
import { waitForApproval } from '../flow/reconcile';
import { groupByLocalDate, remapDate } from '../flow/slots';
import { firstInvalid, validateDetails } from '../flow/validation';
import { clearCheckout, loadCheckout, saveCheckout } from '../lib/checkout';
import { customerTimeZone } from '../lib/timezone';
import { answerErrors, answersPayload } from '@/lib/questions';
import type { FieldErrors, InputKey, PaymentChoice, ServiceOption, SlotRecord } from '../types';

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
	const resuming = useRef( false );
	const service = selectedService( state );

	const nonce = useRef< Promise< void > >();
	useEffect( () => {
		nonce.current = refreshNonce();
	}, [] );

	const confirmed = ( event: Parameters< typeof dispatch >[ 0 ] ) => {
		clearCheckout();
		if ( config.redirectUrl ) {
			navigate( config.redirectUrl );
			return;
		}
		dispatch( event );
	};

	/**
	 * Shows the services, or the card checkout this tab was in before a reload or bank redirect.
	 * @param loaded
	 */
	const open = async ( loaded: ServiceOption[] ) => {
		if ( resuming.current ) {
			return;
		}
		const checkout = loadCheckout();
		if ( ! checkout || ! loaded.some( item => String( item.id ) === checkout.serviceId ) ) {
			dispatch( { type: 'SERVICES_LOADED', services: loaded } );
			return;
		}
		resuming.current = true;
		// A cached page carries an old nonce; the check below needs the fresh one.
		await nonce.current;
		const result = await syncPayment( checkout.booking.manage_token );
		resuming.current = false;
		dispatch( { type: 'SERVICES_LOADED', services: loaded } );
		// An unanswered check says nothing about the payment, so the checkout stays open.
		const status = result.data?.status ?? ( result.status === 404 ? 'expired' : 'pending' );
		if ( status === 'approved' ) {
			confirmed( { type: 'RESUMED', checkout, paid: true } );
		} else if ( status === 'pending' ) {
			dispatch( { type: 'RESUMED', checkout, paid: false } );
		} else {
			clearCheckout();
		}
	};

	useEffect( () => {
		if ( state.step !== 'loading' ) {
			return;
		}
		if ( services.isSuccess ) {
			open( services.data );
		} else if ( services.isError ) {
			dispatch( { type: 'SERVICES_FAILED' } );
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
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
	const submit = async (): Promise< InputKey | undefined > => {
		if ( latch.current || ! service || ! state.slot ) {
			return undefined;
		}
		const questions = service.questions ?? [];
		const errors = validateDetails( state.fields, questions, state.answers );
		const invalid = firstInvalid( errors, questions );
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
			answers: answersPayload( questions, state.answers ),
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
			} else if (
				result.status === 422 &&
				firstInvalid( ( answerErrors( result.errors ) ?? {} ) as FieldErrors, questions )
			) {
				const fieldErrors = answerErrors( result.errors ) as FieldErrors;
				dispatch( { type: 'INVALID', errors: fieldErrors } );
				return firstInvalid( fieldErrors, questions );
			} else if ( result.status === 422 && result.message ) {
				// The service's questions may have changed since the form loaded them.
				if ( answerErrors( result.errors ) ) {
					client.invalidateQueries( { queryKey: visitorKeys.services } );
				}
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
		if ( booked.client_secret ) {
			saveCheckout( {
				serviceId: String( service.id ),
				slot: state.slot,
				date: state.date ?? state.slot.businessDate,
				fields: state.fields,
				booking: booked,
			} );
		}
		dispatch( { type: 'BOOKED', result: booked } );
		return undefined;
	};

	const paid = async () => {
		const token = state.booking?.manage_token ?? '';
		dispatch( { type: 'PAID' } );
		const status = await waitForApproval(
			async () => ( await syncPayment( token ) ).data?.status ?? '',
			{ sleep },
		);
		if ( status === 'approved' ) {
			confirmed( { type: 'RECONCILED', status } );
			return;
		}
		clearCheckout();
		dispatch( { type: 'RECONCILED', status } );
	};

	const endCheckout = async ( lapsed: boolean ) => {
		const result = await abandonPayment( state.booking?.manage_token ?? '' );
		if ( result.data?.status === 'approved' ) {
			confirmed( { type: 'RECONCILED', status: 'approved' } );
			return;
		}
		clearCheckout();
		invalidateSlots();
		dispatch( { type: 'CHECKOUT_LEFT', lapsed } );
	};

	/** The visitor goes back to choose another time; the held one becomes free. */
	const leaveCheckout = () => endCheckout( false );

	/** Stripe says the payment was cancelled, because the hold ran out or the owner ended it. */
	const checkoutClosed = () => endCheckout( true );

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
		leaveCheckout,
		checkoutClosed,
	};
}

export type BookingFlow = ReturnType< typeof useBookingFlow >;
