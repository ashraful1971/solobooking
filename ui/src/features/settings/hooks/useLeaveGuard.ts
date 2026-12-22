import { useEffect, useRef } from '@wordpress/element';
import { isInAppLeave } from '../lib/leave';

/**
 * While there are unsaved changes: the browser asks before reloads and full navigations, and
 * links to other screens of the app (WP submenu items, router links) go through `onIntercept`.
 * Browser Back/Forward between hash routes cannot be intercepted (design D5).
 * @param dirty
 * @param onIntercept
 */
export const useLeaveGuard = ( dirty: boolean, onIntercept: ( href: string ) => void ) => {
	const latest = useRef( onIntercept );
	latest.current = onIntercept;

	useEffect( () => {
		if ( ! dirty ) {
			return;
		}
		const onBeforeUnload = ( event: BeforeUnloadEvent ) => {
			event.preventDefault();
			event.returnValue = true;
		};
		const onClick = ( event: MouseEvent ) => {
			if (
				event.defaultPrevented ||
				event.button !== 0 ||
				event.metaKey ||
				event.ctrlKey ||
				event.shiftKey ||
				event.altKey
			) {
				return;
			}
			const link = ( event.target as Element | null )?.closest?.( 'a[href]' );
			if ( ! ( link instanceof HTMLAnchorElement ) || ( link.target && link.target !== '_self' ) ) {
				return;
			}
			if ( isInAppLeave( link.href, window.location ) ) {
				event.preventDefault();
				event.stopPropagation();
				latest.current( link.href );
			}
		};
		window.addEventListener( 'beforeunload', onBeforeUnload );
		document.addEventListener( 'click', onClick, true );
		return () => {
			window.removeEventListener( 'beforeunload', onBeforeUnload );
			document.removeEventListener( 'click', onClick, true );
		};
	}, [ dirty ] );
};
