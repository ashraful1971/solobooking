import { useEffect, useMemo, useState } from '@wordpress/element';
import type { DashboardData } from '../types';
import { momentAt, type Clock } from '../lib/time';

const MINUTE = 60_000;

/**
 * The business wall clock, anchored to the server's `now` so a wrong device clock cannot skew the
 * hero or agenda. Ticks on minute boundaries and catches up when the tab becomes visible again.
 * @param data
 * @param fetchedAt
 */
export const useDashboardClock = (
	data: DashboardData | undefined,
	fetchedAt: number,
): Clock | null => {
	const offset = useMemo(
		() => ( data ? Date.parse( data.now ) - fetchedAt : 0 ),
		[ data, fetchedAt ],
	);
	const zone = data?.business_tz;
	const [ , setTick ] = useState( 0 );

	useEffect( () => {
		if ( ! zone ) {
			return;
		}
		let timer: number;
		const schedule = () => {
			window.clearTimeout( timer );
			if ( document.hidden ) {
				return;
			}
			setTick( tick => tick + 1 );
			timer = window.setTimeout( schedule, MINUTE - ( ( Date.now() + offset ) % MINUTE ) + 50 );
		};
		const onVisible = () => ! document.hidden && schedule();
		const onShow = ( event: PageTransitionEvent ) => event.persisted && schedule();
		timer = window.setTimeout( schedule, MINUTE - ( ( Date.now() + offset ) % MINUTE ) + 50 );
		document.addEventListener( 'visibilitychange', onVisible );
		window.addEventListener( 'pageshow', onShow );
		return () => {
			window.clearTimeout( timer );
			document.removeEventListener( 'visibilitychange', onVisible );
			window.removeEventListener( 'pageshow', onShow );
		};
	}, [ zone, offset ] );

	if ( ! zone ) {
		return null;
	}
	const instant = Math.floor( ( Date.now() + offset ) / MINUTE ) * MINUTE;
	return { ...momentAt( instant, zone ), instant };
};
