import { getConfig, type ManagedBooking } from '../types';
import { formatInstant } from './locale';
import { wallTimeToInstant } from './timezone';
import { restUrl } from '../../lib/restUrl';

export interface ApiResult< T > {
	ok: boolean;
	status?: number;
	data?: T;
	message?: string;
}

export function manageTokenFromSearch( search: string ): string {
	const token = new URLSearchParams( search ).get( 'sb_manage' ) ?? '';
	return /^[A-Za-z0-9_-]+$/.test( token ) ? token : '';
}

export function bookAgainUrl( href: string ): string {
	const url = new URL( href );
	url.searchParams.delete( 'sb_manage' );
	return url.toString();
}

export interface ManageTimes {
	day: string;
	primary: { range: string; zone: string };
	secondary: { range: string; zone: string } | null;
}

const toWall = ( local: string ) => ( {
	date: local.substring( 0, 10 ),
	time: local.substring( 11, 19 ),
} );

// Primary zone follows timezone_mode; the other zone is only shown when the wall clocks differ.
export function manageTimes(
	booking: Pick< ManagedBooking, 'start_local' | 'end_local' | 'business_tz' | 'customer_tz' >,
	mode: string | undefined,
	locale?: string,
): ManageTimes {
	const { business_tz: business } = booking;
	const customer = booking.customer_tz || business;
	const start = toWall( booking.start_local );
	const end = toWall( booking.end_local );
	const startAt = wallTimeToInstant( start.date, start.time, business );
	const endAt = wallTimeToInstant( end.date, end.time, business );
	const timeOf = ( at: Date, zone: string ) => formatInstant( at, zone, { timeStyle: 'short' } );
	const rangeIn = ( zone: string ) => `${ timeOf( startAt, zone ) } – ${ timeOf( endAt, zone ) }`;
	const customerFirst = mode === 'customer' && customer !== business;
	const [ first, second ] = customerFirst ? [ customer, business ] : [ business, customer ];
	const dayIn = ( zone: string ) =>
		new Intl.DateTimeFormat( locale, { dateStyle: 'full', timeZone: zone } ).format( startAt );
	const differs = first !== second && rangeIn( first ) !== rangeIn( second );

	return {
		day: dayIn( first ),
		primary: { range: rangeIn( first ), zone: first },
		secondary: differs
			? { range: `${ dayIn( second ) }, ${ rangeIn( second ) }`, zone: second }
			: null,
	};
}

async function call< T >( path: string, method: 'GET' | 'POST' ): Promise< ApiResult< T > > {
	const config = getConfig();
	try {
		const response = await fetch( restUrl( config.rest_url, path ), {
			method,
			headers: { 'Content-Type': 'application/json', 'X-SB-Nonce': config.nonce ?? '' },
		} );
		const json = await response.json().catch( () => null );
		if ( ! response.ok ) {
			return { ok: false, status: response.status, message: json?.message };
		}
		return { ok: true, status: response.status, data: json?.data, message: json?.message };
	} catch {
		return { ok: false };
	}
}

export const fetchManagedBooking = ( token: string ) =>
	call< ManagedBooking >( `manage/${ token }`, 'GET' );

export const cancelManagedBooking = ( token: string ) =>
	call< unknown >( `manage/${ token }/cancel`, 'POST' );
