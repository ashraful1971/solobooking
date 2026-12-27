import { restUrl } from '@/lib/restUrl';
import { getConfig } from '../types';
import type {
	BookingRequest,
	BookResult,
	ManagedBooking,
	ServiceOption,
	SlotsByDate,
} from '../types';

export interface ApiResult< T > {
	ok: boolean;
	status?: number;
	data?: T;
	message?: string;
	/** Machine-readable error code (e.g. `slot_unavailable`). */
	code?: string;
	/** Field-keyed messages of a 422, e.g. `answers.<id>`. */
	errors?: Record< string, string >;
}

/** A failed read, so React Query can retry and show the error state. */
export class RequestError extends Error {
	status: number;

	constructor( status: number, message = '' ) {
		super( message );
		this.status = status;
	}
}

async function call< T >( path: string, init: RequestInit = {} ): Promise< ApiResult< T > > {
	const config = getConfig();
	try {
		const response = await fetch( restUrl( config.rest_url, path ), {
			...init,
			headers: { 'Content-Type': 'application/json', 'X-SB-Nonce': config.nonce ?? '' },
		} );
		const json = await response.json().catch( () => null );
		if ( ! response.ok ) {
			return {
				ok: false,
				status: response.status,
				message: json?.message,
				code: json?.code,
				errors: json?.errors && typeof json.errors === 'object' ? json.errors : undefined,
			};
		}
		return { ok: true, status: response.status, data: json?.data, message: json?.message };
	} catch {
		return { ok: false };
	}
}

async function read< T >( path: string ): Promise< T > {
	const result = await call< T >( path );
	if ( ! result.ok ) {
		throw new RequestError( result.status ?? 0, result.message );
	}
	return result.data as T;
}

export async function refreshNonce(): Promise< void > {
	const result = await call< { nonce?: string } >( 'nonce' );
	if ( result.ok && result.data?.nonce ) {
		getConfig().nonce = result.data.nonce;
	}
}

export const getServices = async () => {
	const data = await read< ServiceOption[] >( 'all_booking_types' );
	return Array.isArray( data ) ? data : [];
};

export const getSlotMonth = async ( serviceId: string, year: number, month: number ) =>
	( await read< SlotsByDate >(
		`bookings/slots?month=${ month }&year=${ year }&type=${ serviceId }`,
	) ) ?? {};

export const submitBooking = ( values: BookingRequest ) =>
	call< BookResult >( 'bookings/book', { method: 'POST', body: JSON.stringify( values ) } );

export const getManaged = ( token: string ) => read< ManagedBooking >( `manage/${ token }` );

/**
 * Has the server look for the card payment itself, so confirming never waits for Stripe's webhook.
 * @param token
 */
export const syncPayment = ( token: string ) =>
	call< ManagedBooking >( `manage/${ token }/payment`, { method: 'POST' } );

/**
 * Leaves the card checkout and frees its time.
 * @param token
 */
export const abandonPayment = ( token: string ) =>
	call< ManagedBooking >( `manage/${ token }/payment`, { method: 'DELETE' } );

export const cancelManaged = ( token: string ) =>
	call< ManagedBooking >( `manage/${ token }/cancel`, { method: 'POST' } );
