/**
 * Central client for the admin REST API. One place for the base URL, the
 * WordPress nonce, and the { success, data, message } envelope handling.
 */

import { __, sprintf } from '@wordpress/i18n';

const base = (): string => `${ soloBooking.rest_url }solo-booking/v1/`;

const headers = (): HeadersInit => ( {
	'Content-Type': 'application/json',
	'X-WP-Nonce': soloBooking.nonce,
} );

async function request< T >( method: string, endpoint: string, body?: unknown ): Promise< T > {
	const res = await fetch( base() + endpoint, {
		method,
		headers: headers(),
		body: body === undefined ? undefined : JSON.stringify( body ),
	} );

	let json: unknown = null;
	try {
		json = await res.json();
	} catch {
		json = null;
	}

	if ( ! res.ok ) {
		const message = ( json as { message?: string } | null )?.message;
		throw new Error(
			message ??
				sprintf(
					/* translators: %d: HTTP status code */
					__( 'Request failed (%d)', 'solo-booking' ),
					res.status,
				),
		);
	}

	return json as T;
}

export const api = {
	get: < T = unknown >( endpoint: string ) => request< T >( 'GET', endpoint ),
	post: < T = unknown >( endpoint: string, body?: unknown ) =>
		request< T >( 'POST', endpoint, body ),
	put: < T = unknown >( endpoint: string, body?: unknown ) => request< T >( 'PUT', endpoint, body ),
	patch: < T = unknown >( endpoint: string, body?: unknown ) =>
		request< T >( 'PATCH', endpoint, body ),
	delete: < T = unknown >( endpoint: string ) => request< T >( 'DELETE', endpoint ),
};
