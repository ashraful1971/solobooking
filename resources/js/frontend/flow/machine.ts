import { __ } from '@wordpress/i18n';
import type {
	BookResult,
	DetailsFields,
	FieldErrors,
	FieldKey,
	PaymentChoice,
	ServiceOption,
	SlotRecord,
} from '../types';
import { answerKey, type AnswerValues } from '@/lib/questions';
import { offeredMethods } from './billing';
import type { Reconciled } from './reconcile';
import type { SavedCheckout } from '../lib/checkout';

export type Step =
	| 'loading'
	| 'loadError'
	| 'noServices'
	| 'services'
	| 'time'
	| 'details'
	| 'card'
	| 'confirming'
	| 'success'
	| 'processing'
	| 'failed';

export interface FlowSpec {
	opensOnFirstService: boolean;
	available: PaymentChoice[];
	zone: string;
	hour12: boolean;
}

export interface FlowState {
	step: Step;
	services: ServiceOption[];
	serviceId: string | null;
	date: string | null;
	slot: SlotRecord | null;
	fields: DetailsFields;
	/** Answers to the service's questions by id; kept when the visitor goes back. */
	answers: AnswerValues;
	method: PaymentChoice | '';
	errors: FieldErrors;
	notice: string;
	zone: string;
	hour12: boolean;
	submitting: boolean;
	booking: BookResult | null;
	payError: string;
	spec: FlowSpec;
}

export type FlowEvent =
	| { type: 'SERVICES_LOADED'; services: ServiceOption[] }
	| { type: 'SERVICES_FAILED' }
	| { type: 'RETRY' }
	| { type: 'CHOOSE_SERVICE'; id: string }
	| { type: 'OPEN_SERVICES' }
	| { type: 'AVAILABILITY'; dates: string[] }
	| { type: 'PICK_DATE'; date: string }
	| { type: 'PICK_SLOT'; slot: SlotRecord; date: string }
	| { type: 'OPEN_TIME' }
	| { type: 'SET_FIELD'; key: FieldKey; value: string }
	| { type: 'SET_ANSWER'; id: string; value: string }
	| { type: 'SET_METHOD'; method: PaymentChoice }
	| { type: 'SET_ZONE'; zone: string; date?: string }
	| { type: 'SET_HOUR12'; hour12: boolean }
	| { type: 'INVALID'; errors: FieldErrors }
	| { type: 'SUBMIT' }
	| { type: 'CONFLICT' }
	| { type: 'REJECTED'; message: string }
	| { type: 'SUBMIT_FAILED'; message?: string }
	| { type: 'BOOKED'; result: BookResult }
	| { type: 'PAY_FAILED'; message: string }
	| { type: 'PAID' }
	| { type: 'RECONCILED'; status: Reconciled }
	| { type: 'RESUMED'; checkout: SavedCheckout; paid: boolean }
	| { type: 'CHECKOUT_LEFT'; lapsed: boolean }
	| { type: 'RESTART' };

const emptyFields = (): DetailsFields => ( { name: '', email: '', phone: '', description: '' } );

export const conflictNotice = () =>
	__(
		'That time was just booked. Choose another time. Your details are saved here.',
		'solo-booking',
	);

export const lapsedNotice = () =>
	__(
		'Your time is no longer held and nothing was charged. Choose a time to continue. Your details are saved here.',
		'solo-booking',
	);

export function initialState( spec: FlowSpec ): FlowState {
	return {
		step: 'loading',
		services: [],
		serviceId: null,
		date: null,
		slot: null,
		fields: emptyFields(),
		answers: {},
		method: '',
		errors: {},
		notice: '',
		zone: spec.zone,
		hour12: spec.hour12,
		submitting: false,
		booking: null,
		payError: '',
		spec,
	};
}

export const selectedService = ( state: FlowState ): ServiceOption | undefined =>
	state.services.find( service => String( service.id ) === state.serviceId );

function choose( state: FlowState, id: string ): FlowState {
	const service = state.services.find( item => String( item.id ) === id );
	if ( ! service ) {
		return state;
	}
	return {
		...state,
		step: 'time',
		serviceId: id,
		date: null,
		slot: null,
		notice: '',
		errors: {},
		method: offeredMethods( service, state.spec.available )[ 0 ] ?? '',
	};
}

function arrive( state: FlowState, services: ServiceOption[] ): FlowState {
	const next = { ...state, services };
	if ( services.length === 0 ) {
		return { ...next, step: 'noServices' };
	}
	if ( services.length === 1 || state.spec.opensOnFirstService ) {
		return choose( next, String( services[ 0 ].id ) );
	}
	return { ...next, step: 'services' };
}

export function reducer( state: FlowState, event: FlowEvent ): FlowState {
	switch ( event.type ) {
		case 'SERVICES_LOADED':
			return arrive( state, event.services );
		case 'SERVICES_FAILED':
			return { ...state, step: 'loadError' };
		case 'RETRY':
			return { ...state, step: 'loading' };
		case 'CHOOSE_SERVICE':
			return choose( state, event.id );
		case 'OPEN_SERVICES':
			if ( state.services.length < 2 ) {
				return state;
			}
			return { ...state, step: 'services', serviceId: null, slot: null, date: null, notice: '' };
		case 'AVAILABILITY': {
			const keep = state.date && event.dates.includes( state.date );
			return keep ? state : { ...state, date: event.dates[ 0 ] ?? null };
		}
		case 'PICK_DATE':
			return { ...state, date: event.date, notice: '' };
		case 'PICK_SLOT':
			return { ...state, step: 'details', slot: event.slot, date: event.date, notice: '' };
		case 'OPEN_TIME':
			return { ...state, step: 'time', slot: null, notice: '', errors: {} };
		case 'SET_FIELD': {
			const errors = { ...state.errors };
			delete errors[ event.key ];
			delete errors.form;
			return { ...state, fields: { ...state.fields, [ event.key ]: event.value }, errors };
		}
		case 'SET_ANSWER': {
			const errors = { ...state.errors };
			delete errors[ answerKey( event.id ) ];
			delete errors.form;
			return { ...state, answers: { ...state.answers, [ event.id ]: event.value }, errors };
		}
		case 'SET_METHOD':
			return { ...state, method: event.method };
		case 'SET_ZONE':
			return { ...state, zone: event.zone, date: event.date ?? state.date };
		case 'SET_HOUR12':
			return { ...state, hour12: event.hour12 };
		case 'INVALID':
			return { ...state, errors: event.errors };
		case 'SUBMIT':
			return { ...state, submitting: true, errors: {} };
		case 'CONFLICT':
			return {
				...state,
				step: 'time',
				slot: null,
				submitting: false,
				notice: conflictNotice(),
			};
		case 'REJECTED':
			return { ...state, submitting: false, errors: { form: event.message } };
		case 'SUBMIT_FAILED':
			return {
				...state,
				submitting: false,
				errors: {
					form:
						event.message ||
						__( 'We could not complete your booking. Please try again.', 'solo-booking' ),
				},
			};
		case 'BOOKED': {
			const { result } = event;
			let step: Step = 'failed';
			if ( result.client_secret ) {
				step = 'card';
			} else if ( result.status === 'approved' ) {
				step = 'success';
			}
			return { ...state, submitting: false, booking: result, step, payError: '' };
		}
		case 'PAY_FAILED':
			return { ...state, payError: event.message };
		case 'PAID':
			return { ...state, step: 'confirming', payError: '' };
		case 'RECONCILED': {
			const map: Record< Reconciled, Step > = {
				approved: 'success',
				pending: 'processing',
				failed: 'failed',
			};
			return { ...state, step: map[ event.status ] };
		}
		case 'RESUMED': {
			const { serviceId, slot, date, fields, booking } = event.checkout;
			return {
				...state,
				step: event.paid ? 'success' : 'card',
				serviceId,
				slot,
				date,
				fields,
				booking,
				method: 'stripe',
			};
		}
		case 'CHECKOUT_LEFT':
			return {
				...state,
				step: 'time',
				slot: null,
				booking: null,
				payError: '',
				notice: event.lapsed ? lapsedNotice() : '',
			};
		case 'RESTART':
			return arrive(
				{ ...initialState( state.spec ), zone: state.zone, hour12: state.hour12 },
				state.services,
			);
	}
	return state;
}
