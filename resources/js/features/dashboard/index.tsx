import { __ } from '@wordpress/i18n';
import { useNavigate } from 'react-router';
import Button from '@/components/atoms/Button';
import DateTile from '@/components/atoms/DateTile';
import Panel from '@/components/atoms/Panel';
import { ErrorState, LoadingState } from '@/components/molecules/StateViews';
import PageLayout from '@/layout/PageLayout';
import { siteLocale } from '@/lib/format';
import { BookingLinkTools, SetupGate, SetupWarning } from '@/shared/setup';
import { useDashboard } from './api';
import Agenda from './components/Agenda/Agenda';
import DashboardSkeleton from './components/DashboardSkeleton';
import DayTourDialog from './components/DayTour/DayTourDialog';
import MonthCalendar from './components/MonthCalendar/MonthCalendar';
import NeedsAttention from './components/NeedsAttention/NeedsAttention';
import StatisticsStrip from './components/Statistics/StatisticsStrip';
import UpNextHero from './components/UpNextHero/UpNextHero';
import { daySummary, firstName, greetingFor } from './lib/summary';
import { noonOf } from './lib/time';
import { useDashboardScreen } from './useDashboardScreen';
import './dashboard.css';

const DashboardScreen = () => {
	const navigate = useNavigate();
	const {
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
	} = useDashboardScreen();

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
			<div>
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
