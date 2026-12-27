import { useEffect } from '@wordpress/element';
import { routes } from '@/config/routes';
import { routeToSubmenuHref, screenTitle } from './menu';

const SUBMENU = '#toplevel_page_solo-booking .wp-submenu';
const originalTitle = typeof document === 'undefined' ? '' : document.title;

/**
 * Hash routes never reload the page, so WP's server-rendered submenu highlight and
 * document title go stale. Only the `current` class, `aria-current` and the title change.
 * @param pathname
 */
export const useWpMenuSync = ( pathname: string ) => {
	useEffect( () => {
		const href = routeToSubmenuHref( pathname );
		document.querySelectorAll< HTMLAnchorElement >( `${ SUBMENU } a` ).forEach( link => {
			const active = link.getAttribute( 'href' )?.endsWith( href ) ?? false;
			link.classList.toggle( 'current', active );
			link.parentElement?.classList.toggle( 'current', active );
			if ( active ) {
				link.setAttribute( 'aria-current', 'page' );
			} else {
				link.removeAttribute( 'aria-current' );
			}
		} );

		const screen = routes.find( route => href.endsWith( `#${ route.path }` ) )?.label ?? '';
		document.title = screenTitle( screen, originalTitle );
	}, [ pathname ] );
};
