import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { useLayoutPreferences } from '@/layout/preferences/context';
import { monthOf } from '@/lib/dates';
import { queryKeys } from '@/lib/queryKeys';
import { toast } from '@/lib/toast';
import { weekStartsOn } from '@/lib/week';
import { useDashboard, useDashboardCalendar, useDashboardDay, useDashboardStatistics } from './api';
import { useDashboardClock } from './hooks/useDashboardClock';
import { useStatisticsRange } from './hooks/useStatisticsRange';
import { monthGrid, shiftMonth } from './lib/calendarGrid';
import { selectHero } from './lib/hero';
import { laterToday } from './lib/openGaps';
import { useBookingEditor } from './seams';

/** The day on screen, its queries, the business clock and the dialogs of the Dashboard. */
export function useDashboardScreen() {
	const { preferences } = useLayoutPreferences();
	const queryClient = useQueryClient();
	const summary = useDashboard();
	const data = summary.data;
	const clock = useDashboardClock( data, summary.dataUpdatedAt );

	// Past local midnight the loaded "today" is yesterday: show a wait until the refetch lands.
	const rolledOver = Boolean( data && clock && clock.date !== data.today );
	const live = rolledOver ? undefined : data;
	const today = clock?.date ?? data?.today ?? '';
	const [ picked, setPicked ] = useState< string | null >( null );
	const [ shownMonth, setShownMonth ] = useState< string | null >( null );
	const [ direction, setDirection ] = useState( 0 );
	const [ touring, setTouring ] = useState( false );
	const retried = useRef( false );

	const selected = picked ?? today;
	const month = shownMonth ?? ( today ? monthOf( today ) : '' );
	const grid = month ? monthGrid( month, weekStartsOn() ) : null;
	const inGrid = Boolean( grid && selected >= grid.from && selected <= grid.to );

	const calendar = useDashboardCalendar(
		grid?.from ?? '',
		grid?.to ?? '',
		Boolean( data && grid ),
	);
	const selectedOnly = useDashboardCalendar(
		selected,
		selected,
		Boolean( data && selected && ! inGrid ),
	);
	const isToday = selected === today;
	const day = useDashboardDay( selected, Boolean( data && selected && ! isToday ) );
	const [ query, setQuery ] = useStatisticsRange( today );
	const statistics = useDashboardStatistics( query, Boolean( data ) && preferences.statistics );

	// Local midnight: the server's idea of "today" is stale, so fetch the new day.
	useEffect( () => {
		if ( data && clock && clock.date !== data.today ) {
			void queryClient.invalidateQueries( { queryKey: queryKeys.dashboard } );
		}
	}, [ clock?.date, data?.today ] ); // eslint-disable-line react-hooks/exhaustive-deps

	useEffect( () => {
		if ( ! rolledOver || ! summary.isError ) {
			return undefined;
		}
		const timer = window.setTimeout( () => void summary.refetch(), 30_000 );
		return () => window.clearTimeout( timer );
	}, [ rolledOver, summary.isError, summary.errorUpdatedAt ] ); // eslint-disable-line react-hooks/exhaustive-deps

	useEffect( () => {
		if ( data && retried.current ) {
			retried.current = false;
			toast( { title: __( 'Dashboard loaded', 'solo-booking' ) } );
			document.querySelector< HTMLElement >( '#solo-booking h1' )?.focus();
		}
	}, [ data ] );

	const todayBookings = live?.today_bookings ?? [];
	const editor = useBookingEditor( [
		...todayBookings,
		...( live?.upcoming_bookings ?? [] ),
		...( live?.attention.items ?? [] ),
		...( day.data?.bookings ?? [] ),
	] );
	const hero =
		live && clock ? selectHero( [ ...todayBookings, ...live.upcoming_bookings ], clock ) : null;
	const agenda = isToday
		? laterToday( todayBookings, clock?.instant ?? 0, hero?.booking.id )
		: day.data?.bookings ?? [];
	const selectedHours =
		calendar.data?.days[ selected ]?.hours ?? selectedOnly.data?.days[ selected ]?.hours;

	const select = ( date: string ) => {
		setDirection( date > selected ? 1 : -1 );
		setPicked( date );
		setShownMonth( monthOf( date ) );
	};
	const shift = ( by: number ) => {
		setDirection( by );
		setShownMonth( shiftMonth( month, by ) );
	};
	const goToday = () => {
		setDirection( Math.sign( today.localeCompare( selected ) ) );
		setPicked( null );
		setShownMonth( null );
	};
	const retry = () => {
		retried.current = true;
		void summary.refetch();
	};

	return {
		preferences,
		summary,
		data,
		live,
		clock,
		rolledOver,
		today,
		todayBookings,
		selected,
		isToday,
		selectedHours,
		month,
		grid,
		direction,
		select,
		shift,
		goToday,
		calendar,
		day,
		agenda,
		hero,
		editor,
		query,
		setQuery,
		statistics,
		touring,
		setTouring,
		retry,
	};
}
