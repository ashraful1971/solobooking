import { getConfig, type FormValues } from '../types';

export interface ApiResult< T > {
	ok: boolean;
	data?: T;
	message?: string;
}

export async function refreshNonce(): Promise< void > {
	try {
		const response = await fetch( `${ getConfig().rest_url }solo-booking/v1/nonce` );
		const json = await response.json();
		if ( json?.data?.nonce ) {
			getConfig().nonce = json.data.nonce;
		}
	} catch {
		// the localized nonce is still used
	}
}

export async function submitBooking(
	values: FormValues,
): Promise< ApiResult< { client_secret?: string } > > {
	const config = getConfig();
	try {
		const response = await fetch( `${ config.rest_url }solo-booking/v1/bookings/book`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', 'X-SB-Nonce': config.nonce ?? '' },
			body: JSON.stringify( values ),
		} );
		const json = await response.json();
		if ( ! response.ok ) {
			return { ok: false, message: json?.message };
		}
		return { ok: true, data: json?.data ?? {}, message: json?.message };
	} catch {
		return { ok: false };
	}
}
