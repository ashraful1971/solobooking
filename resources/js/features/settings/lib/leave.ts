/**
 * Whether following `href` leaves the Settings screen for another screen of this app (a WP
 * submenu item or router link): same document, a hash route outside `/settings`.
 * @param href
 * @param current
 */
export const isInAppLeave = ( href: string, current: Location | URL ): boolean => {
	let url: URL;
	try {
		url = new URL( href, current.href );
	} catch {
		return false;
	}
	if ( url.origin !== current.origin || url.pathname !== current.pathname ) {
		return false;
	}
	const route = url.hash.replace( /^#/, '' ).split( '?' )[ 0 ];
	if ( url.search !== current.search ) {
		// Another admin page reached through a full load: beforeunload covers it.
		return false;
	}
	return route !== '' && route !== '/settings' && ! route.startsWith( '/settings/' );
};
