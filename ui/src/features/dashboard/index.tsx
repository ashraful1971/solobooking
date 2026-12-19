import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { useNavigate } from 'react-router';
import StatCard from './components/StatCard';
import PageLayout from '@/layout/PageLayout';
import { useLayoutPreferences } from '@/layout/preferences/context';
import DateTile from '@/components/atoms/DateTile';
import { siteLocale } from '@/lib/format';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import UpcomingBookings from './components/UpcomingBookings';
import TodaySchedule from './components/TodaySchedule';
import SetupChecklist from './components/SetupChecklist';
import NewBookingDrawer from '@/features/bookings/components/NewBookingDrawer';
import { isSetupComplete } from './setup';
import { formatMoney } from '@/lib/money';
import { toast } from '@/components/ui/use-toast';
import { ErrorState } from '@/components/molecules/StateViews';
import { useDashboard } from './api';

/* ── Skeleton ──────────────────────────────────── */
const StatCardSkeleton = () => (
	<div
		style={ {
			background: 'var(--sb-card)',
			borderRadius: 'var(--sb-radius)',
			padding: '20px 22px',
			boxShadow: 'var(--sb-shadow-sm)',
			border: '1px solid var(--sb-border)',
		} }
	>
		<div
			style={ {
				display: 'flex',
				justifyContent: 'space-between',
				alignItems: 'flex-start',
				marginBottom: 14,
			} }
		>
			<div style={ { display: 'flex', flexDirection: 'column', gap: 8 } }>
				<Skeleton width={ 72 } height={ 11 } />
				<Skeleton width={ 52 } height={ 28 } />
			</div>
			<Skeleton width={ 38 } height={ 38 } radius={ 10 } />
		</div>
		<Skeleton width={ 110 } height={ 11 } />
	</div>
);

const UpcomingBookingsSkeleton = () => (
	<div
		style={ {
			background: 'var(--sb-card)',
			borderRadius: 'var(--sb-radius)',
			boxShadow: 'var(--sb-shadow-sm)',
			border: '1px solid var(--sb-border)',
			overflow: 'hidden',
		} }
	>
		<div style={ { padding: '18px 22px 14px', borderBottom: '1px solid var(--sb-border)' } }>
			<Skeleton width={ 148 } height={ 14 } />
		</div>
		{ [ 80, 65, 80, 65, 80 ].map( ( w, i ) => (
			<div
				key={ i }
				style={ {
					padding: '14px 22px',
					display: 'flex',
					alignItems: 'center',
					gap: 14,
					borderBottom: i < 4 ? '1px solid var(--sb-border)' : 'none',
				} }
			>
				<Skeleton width={ 36 } height={ 36 } radius={ 18 } />
				<div style={ { flex: 1, display: 'flex', flexDirection: 'column', gap: 6 } }>
					<Skeleton width={ `${ w }%` } height={ 13 } />
					<Skeleton width="40%" height={ 11 } />
				</div>
				<div style={ { display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' } }>
					<Skeleton width={ 82 } height={ 11 } />
					<Skeleton width={ 58 } height={ 20 } radius={ 99 } />
				</div>
				<Skeleton width={ 44 } height={ 14 } />
			</div>
		) ) }
	</div>
);

const TodayScheduleSkeleton = () => (
	<div
		style={ {
			background: 'var(--sb-card)',
			borderRadius: 'var(--sb-radius)',
			padding: '18px 20px',
			boxShadow: 'var(--sb-shadow-sm)',
			border: '1px solid var(--sb-border)',
		} }
	>
		<Skeleton width={ 120 } height={ 14 } className="mb-4" />
		{ [ 100, 90, 80 ].map( ( w, i ) => (
			<div
				key={ i }
				style={ { display: 'flex', gap: 12, marginBottom: i < 2 ? 14 : 0, alignItems: 'center' } }
			>
				<Skeleton width={ 3 } height={ 40 } radius={ 99 } />
				<div style={ { display: 'flex', flexDirection: 'column', gap: 5 } }>
					<Skeleton width={ 56 } height={ 11 } />
					<Skeleton width={ w } height={ 13 } />
					<Skeleton width={ 72 } height={ 11 } />
				</div>
			</div>
		) ) }
	</div>
);

const DashboardSkeleton = () => (
	<>
		<div className="sb-grid-4" style={ { marginBottom: 24 } }>
			{ [ 0, 1, 2, 3 ].map( i => (
				<StatCardSkeleton key={ i } />
			) ) }
		</div>
		<div className="sb-grid-sidebar">
			<UpcomingBookingsSkeleton />
			<div style={ { display: 'flex', flexDirection: 'column', gap: 14 } }>
				<TodayScheduleSkeleton />
				<Skeleton height={ 118 } radius={ 14 } />
				<Skeleton height={ 72 } radius={ 14 } />
			</div>
		</div>
	</>
);

/* ── Page ──────────────────────────────────────── */
const Dashboard = () => {
	const { data, isPending, isError, error, refetch } = useDashboard();
	const navigate = useNavigate();
	const { preferences } = useLayoutPreferences();
	const [ isAdding, setIsAdding ] = useState( false );

	const shortcode = '[solo-booking]';
	const copyLink = () => {
		navigator.clipboard?.writeText( shortcode );
		toast( {
			title: __( 'Copied', 'solo-booking' ),
			description: __( 'Shortcode copied to your clipboard.', 'solo-booking' ),
		} );
	};

	const bookingsTrend = data?.trends?.bookings ?? [];
	const revenueTrend = data?.trends?.revenue ?? [];

	return (
		<PageLayout
			title={ __( 'Dashboard', 'solo-booking' ) }
			actions={
				<>
					<button type="button" className="sb-btn sb-btn-secondary" onClick={ copyLink }>
						<Icon name="link" size={ 14 } /> { __( 'Copy Shortcode', 'solo-booking' ) }
					</button>
					<button
						type="button"
						className="sb-btn sb-btn-primary"
						onClick={ () => setIsAdding( true ) }
					>
						<Icon name="plus" size={ 14 } /> { __( 'New Booking', 'solo-booking' ) }
					</button>
				</>
			}
			tile={ <DateTile date={ new Date() } locale={ siteLocale() } /> }
			preferenceRows="dashboard"
		>
			<div className="sb-page">
				{ isPending && <DashboardSkeleton /> }
				{ isError && <ErrorState message={ error.message } onRetry={ refetch } /> }
				{ data && (
					<>
						{ data.setup && ! isSetupComplete( data.setup ) && (
							<SetupChecklist setup={ data.setup } />
						) }
						{ preferences.statistics && (
							<div className="sb-grid-4" style={ { marginBottom: 24 } }>
								<StatCard
									icon="calendar"
									label={ __( 'Total Bookings', 'solo-booking' ) }
									value={ data.total_bookings ?? 0 }
									sub={ __( 'All time', 'solo-booking' ) }
									sparkData={ bookingsTrend }
									color="var(--sb-accent)"
								/>
								<StatCard
									icon="check"
									label={ __( 'Confirmed', 'solo-booking' ) }
									value={ data.approved_bookings ?? 0 }
									sub={ __( 'Confirmed sessions', 'solo-booking' ) }
									sparkData={ bookingsTrend }
									color="var(--sb-green)"
								/>
								<StatCard
									icon="clock"
									label={ __( 'Pending', 'solo-booking' ) }
									value={ data.pending_bookings ?? 0 }
									sub={ __( 'Awaiting confirmation', 'solo-booking' ) }
									sparkData={ bookingsTrend }
									color="oklch(0.62 0.13 70)"
								/>
								<StatCard
									icon="dollar"
									label={ __( 'Revenue', 'solo-booking' ) }
									value={ formatMoney( data.total_revenue ?? 0 ) }
									sub={ __( 'Received in the last 7 days', 'solo-booking' ) }
									sparkData={ revenueTrend }
									color="var(--sb-teal)"
								/>
							</div>
						) }

						<div className="sb-grid-sidebar">
							<UpcomingBookings
								bookings={ data.upcoming_bookings }
								onViewAll={ () => navigate( '/bookings' ) }
							/>

							<div style={ { display: 'flex', flexDirection: 'column', gap: 14 } }>
								<TodaySchedule bookings={ data.today_bookings } />

								<div
									style={ {
										background: 'var(--sb-sidebar)',
										borderRadius: 'var(--sb-radius)',
										padding: '18px 20px',
										color: '#fff',
									} }
								>
									<div
										style={ {
											fontSize: 12,
											color: 'rgba(255,255,255,0.5)',
											marginBottom: 4,
											fontWeight: 500,
										} }
									>
										{ __( 'Your booking form', 'solo-booking' ) }
									</div>
									<div
										style={ {
											fontSize: 13,
											color: 'rgba(255,255,255,0.8)',
											marginBottom: 10,
											lineHeight: 1.5,
										} }
									>
										{ __(
											'Add this shortcode to any page or post to show your booking form:',
											'solo-booking',
										) }
									</div>
									<code
										style={ {
											display: 'block',
											fontSize: 14,
											fontWeight: 600,
											marginBottom: 14,
											color: '#fff',
											background: 'rgba(255,255,255,0.08)',
											borderRadius: 8,
											padding: '8px 12px',
											fontFamily: 'monospace',
										} }
									>
										{ shortcode }
									</code>
									<button
										type="button"
										onClick={ copyLink }
										style={ {
											width: '100%',
											background: 'rgba(255,255,255,0.1)',
											border: '1px solid rgba(255,255,255,0.12)',
											borderRadius: 8,
											padding: '8px 12px',
											fontSize: 12,
											fontWeight: 500,
											color: '#fff',
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'center',
											gap: 6,
											cursor: 'pointer',
											fontFamily: 'inherit',
										} }
									>
										<Icon name="copy" size={ 13 } /> { __( 'Copy shortcode', 'solo-booking' ) }
									</button>
								</div>

								<div
									style={ {
										background: 'var(--sb-accent-light)',
										borderRadius: 'var(--sb-radius)',
										padding: '16px 18px',
										border: '1px solid oklch(0.90 0.07 52)',
									} }
								>
									<div style={ { display: 'flex', gap: 10, alignItems: 'flex-start' } }>
										<Icon name="zap" size={ 16 } className="text-accent" />
										<div>
											<div
												style={ {
													fontSize: 13,
													fontWeight: 600,
													color: 'var(--sb-accent-dark)',
													marginBottom: 3,
												} }
											>
												{ __( 'Tip: Add buffer time', 'solo-booking' ) }
											</div>
											<div
												style={ {
													fontSize: 12,
													color: 'var(--sb-accent-dark)',
													opacity: 0.8,
													lineHeight: 1.5,
												} }
											>
												{ __(
													'Set buffer time between bookings in your Settings → Availability.',
													'solo-booking',
												) }
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>
					</>
				) }
				{ isAdding && <NewBookingDrawer onClose={ () => setIsAdding( false ) } /> }
			</div>
		</PageLayout>
	);
};

export default Dashboard;
