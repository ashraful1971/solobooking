import { SCREEN_PATHS, legacyRedirects } from '@/config/paths';

const DEFAULT_PATH = '/dashboard';
const isScreenPath = ( path: string ) => ( SCREEN_PATHS as readonly string[] ).includes( path );

/**
 * The app route's WP submenu href, e.g. "/options" → "admin.php?page=solo-booking#/settings".
 * @param pathname
 */
export const routeToSubmenuHref = ( pathname: string ): string => {
	const first = `/${ pathname.split( '/' ).filter( Boolean )[ 0 ] ?? '' }`;
	const path = legacyRedirects[ first ] ?? first;
	return `admin.php?page=solo-booking#${ isScreenPath( path ) ? path : DEFAULT_PATH }`;
};

/**
 * "Bookings ‹ Solo Booking ‹ Site — WordPress" from WP's original admin title.
 * @param screen
 * @param originalTitle
 */
export const screenTitle = ( screen: string, originalTitle: string ): string =>
	screen ? `${ screen } ‹ ${ originalTitle }` : originalTitle;
