import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import Button from '@/components/atoms/Button';
import Panel from '@/components/atoms/Panel';
import DateTile from '@/components/atoms/DateTile';
import { ErrorState, LoadingState } from '@/components/molecules/StateViews';
import { toast } from '@/components/ui/use-toast';
import PageLayout from '@/layout/PageLayout';
import { useLayoutPreferences } from '@/layout/preferences/context';
import { siteLocale } from '@/lib/format';
import { queryKeys } from '@/lib/queryKeys';
import { weekStartsOn } from '@/lib/week';
import { useDashboard, useDashboardCalendar, useDashboardDay, useDashboardStatistics } from './api';
import Agenda from './components/Agenda/Agenda';
import DashboardSkeleton from './components/DashboardSkeleton';
import DayTourDialog from './components/DayTour/DayTourDialog';
import MonthCalendar from './components/MonthCalendar/MonthCalendar';
import NeedsAttention from './components/NeedsAttention/NeedsAttention';
import StatisticsStrip from './components/Statistics/StatisticsStrip';
import UpNextHero from './components/UpNextHero/UpNextHero';
import { useDashboardClock } from './hooks/useDashboardClock';
import { useStatisticsRange } from './hooks/useStatisticsRange';
import { selectHero } from './lib/hero';
import { monthGrid, monthOf, shiftMonth } from './lib/calendarGrid';
import { laterToday } from './lib/openGaps';
import { daySummary, firstName, greetingFor } from './lib/summary';
import { noonOf } from './lib/time';
import { BookingLinkTools, SetupGate, SetupWarning } from '@/shared/setup';
import { useBookingEditor } from './seams';
import './dashboard.css';

const DashboardScreen = () => {
	const { preferences } = useLayoutPreferences();
	const navigate = useNavigate();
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
	const heading = useRef< HTMLDivElement >( null );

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

	const greeting = clock ? greetingFor( clock.minutes ) : '';
	const name = firstName( data?.owner.name ?? '' );
	const greet = name ? `${ greeting }, ${ name }` : greeting;
	const title = greeting ? greet : __( 'Dashboard', 'solo-booking' );

	return (
		<PageLayout
			title={ title }
			tile={ <DateTile date={ today ? noonOf( today ) : new Date() } locale={ siteLocale() } /> }
			summary={ live ? daySummary( todayBookings ) : undefined }
			actions={
				data && (
					<>
						<BookingLinkTools />
						<Button variant="primary" icon="plus" onClick={ () => editor.openNew() }>
							{ __( 'New booking', 'solo-booking' ) }
						</Button>
					</>
				)
			}
			preferenceRows="dashboard"
		>
			<div ref={ heading }>
				{ ( summary.isPending || ( rolledOver && ! summary.isError ) ) && (
					<LoadingState label={ __( 'Loading dashboard…', 'solo-booking' ) }>
						<DashboardSkeleton />
					</LoadingState>
				) }
				{ summary.isError && (
					<Panel>
						<ErrorState
							title={ __( "We couldn't load your dashboard", 'solo-booking' ) }
							message={ __(
								'Check your connection and try again. Your saved data is unchanged.',
								'solo-booking',
							) }
							onRetry={ retry }
						/>
					</Panel>
				) }
				{ live && clock && grid && (
					<>
						<SetupWarning />
						<div className="grid grid-cols-[minmax(0,1fr)_clamp(348px,30%,400px)] items-start gap-[var(--sb-gutter)] max-laptop:grid-cols-[minmax(0,1fr)_310px] max-tablet:grid-cols-1">
							<div className="grid min-w-0 gap-[var(--sb-gutter)]">
								<UpNextHero
									hero={ hero }
									canPlay={ todayBookings.length > 0 }
									onView={ editor.openBooking }
									onPlay={ () => setTouring( true ) }
								/>
								<Agenda
									date={ selected }
									isToday={ isToday }
									bookings={ agenda }
									loading={ ! isToday && day.isPending }
									direction={ direction }
									onOpen={ editor.openBooking }
									onNew={ editor.openNew }
								/>
							</div>
							<div className="grid min-w-0 gap-[var(--sb-gutter)]">
								<MonthCalendar
									month={ month }
									selected={ selected }
									today={ today }
									calendar={ calendar.data }
									selectedHours={ selectedHours }
									failed={ calendar.isError }
									direction={ direction }
									onRetry={ () => void calendar.refetch() }
									onSelect={ select }
									onShift={ shift }
									onToday={ goToday }
									onEditHours={ () => navigate( '/settings?tab=availability' ) }
								/>
								<NeedsAttention
									total={ live.attention.total }
									items={ live.attention.items }
									today={ today }
									onOpen={ editor.openBooking }
								/>
							</div>
						</div>
						{ preferences.statistics && (
							<StatisticsStrip
								query={ query }
								data={ statistics.data }
								failed={ statistics.isError }
								today={ today }
								onChange={ setQuery }
								onRetry={ () => void statistics.refetch() }
							/>
						) }
						<DayTourDialog
							open={ touring }
							onOpenChange={ setTouring }
							date={ today }
							summary={ daySummary( todayBookings ) }
							bookings={ todayBookings }
							onView={ booking => {
								setTouring( false );
								editor.openBooking( booking );
							} }
							onNew={ prefill => {
								setTouring( false );
								editor.openNew( prefill );
							} }
						/>
					</>
				) }
			</div>
			{ editor.dialogs }
		</PageLayout>
	);
};

const Dashboard = () => {
	// Starts the summary request alongside /setup instead of after the gate opens (same cache entry).
	useDashboard();
	return (
		<SetupGate>
			<DashboardScreen />
		</SetupGate>
	);
};

export default Dashboard;
