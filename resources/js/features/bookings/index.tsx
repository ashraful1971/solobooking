import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import DateTile from '@/components/atoms/DateTile';
import Panel from '@/components/atoms/Panel';
import Skeleton from '@/components/atoms/Skeleton';
import FilterChips from '@/components/molecules/FilterChips';
import Pagination from '@/components/molecules/Pagination';
import { ErrorState, LoadingState } from '@/components/molecules/StateViews';
import PageLayout from '@/layout/PageLayout';
import { wallDate } from '@/lib/dates';
import { siteLocale } from '@/lib/format';
import { BookingDialog, NewBookingDialog } from '@/shared/booking-editor';
import { PER_PAGE } from './api';
import AgendaEmpty from './components/AgendaEmpty';
import AgendaList from './components/AgendaList';
import AgendaToolbar from './components/AgendaToolbar';
import CalendarClear from './components/CalendarClear';
import FilterBox from './components/FilterBox';
import WeekPanel from './components/WeekPanel';
import { agendaEmptyKind } from './lib/emptyState';
import { headerSummary, pageSummary } from './lib/pageSummary';
import { weekOf } from './lib/timeline';
import { useBookingsScreen } from './useBookingsScreen';
import './bookings.css';

const RowSkeleton = () => (
	<div className="flex h-[var(--visit-height)] items-center gap-[14px] border-t border-row-divider first:border-0">
		<Skeleton width={ 60 } height={ 12 } />
		<Skeleton width={ 37 } height={ 37 } radius="50%" />
		<div className="grid flex-1 gap-2">
			<Skeleton width="45%" height={ 12 } />
			<Skeleton width="30%" height={ 10 } />
		</div>
		<Skeleton width={ 76 } height={ 24 } radius={ 99 } />
	</div>
);

// Reference: design-concepts/coast-v8/bookings.html, bookings.js, bookings.css.
const Bookings = () => {
	const {
		today,
		startOfWeek,
		state,
		dispatch,
		moveWeek,
		filtersOpen,
		setFiltersOpen,
		viewing,
		closeBooking,
		creating,
		closeNew,
		highlightId,
		setHighlightId,
		retrying,
		agenda,
		pageDialogs,
		services,
		exporter,
		filters,
		exportFilters,
		searchPending,
		list,
		data,
		results,
		openBooking,
		openNew,
		changed,
		selectDay,
		retry,
		restoreFocus,
		calendarClear,
		applied,
		dayWindows,
	} = useBookingsScreen();

	const agendaBody = () => {
		if ( results.length > 0 ) {
			return (
				<AgendaList
					bookings={ results }
					today={ today }
					busy={ list.isFetching }
					highlightId={ highlightId }
					onOpen={ openBooking }
					onHighlight={ setHighlightId }
				/>
			);
		}
		if ( list.isFetching ) {
			return (
				<div aria-busy="true" className="pt-2">
					{ Array.from( { length: 3 }, ( _, i ) => (
						<RowSkeleton key={ i } />
					) ) }
				</div>
			);
		}
		return (
			<AgendaEmpty
				kind={ agendaEmptyKind( {
					...filters,
					search: state.search.trim(),
					today,
					pendingTotal: data?.summary.pending ?? 0,
					dateOpen: dayWindows === undefined || dayWindows.length > 0,
				} ) }
				date={ state.date }
				onReset={ () => {
					dispatch( { type: 'reset' } );
					setFiltersOpen( false );
				} }
				onNew={ () => openNew( state.date ? { date: state.date } : {} ) }
			/>
		);
	};

	const body = () => {
		if ( ! data ) {
			if ( list.isError ) {
				return (
					<Panel>
						<ErrorState
							title={ __( "We couldn't load bookings", 'solo-booking' ) }
							message={ __(
								'Check your connection and try again. Your saved data is unchanged.',
								'solo-booking',
							) }
							onRetry={ retry }
						/>
					</Panel>
				);
			}
			return (
				<LoadingState label={ __( 'Loading bookings…', 'solo-booking' ) }>
					<Panel aria-busy="true">
						{ Array.from( { length: 6 }, ( _, i ) => (
							<RowSkeleton key={ i } />
						) ) }
					</Panel>
				</LoadingState>
			);
		}
		if ( calendarClear ) {
			return (
				<CalendarClear
					onNew={ () => openNew() }
					onBookingPage={ () => pageDialogs.open( 'manage' ) }
				/>
			);
		}
		const lastPage = Math.max( 1, Math.ceil( data.total / PER_PAGE ) );
		return (
			<div className="sb-bookings">
				<Panel
					padded={ false }
					aria-label={ __( 'Bookings list', 'solo-booking' ) }
					className="px-[var(--sb-inset)]"
				>
					<h2 ref={ agenda } id="sb-agenda-heading" tabIndex={ -1 } className="sr-only">
						{ __( 'Bookings list', 'solo-booking' ) }
					</h2>
					<AgendaToolbar
						view={ state.view }
						pending={ data.summary.pending }
						search={ state.search }
						filtersOpen={ filtersOpen }
						filtered={ applied.length > 0 }
						onView={ view => dispatch( { type: 'tab', view } ) }
						onSearch={ value => dispatch( { type: 'search', search: value } ) }
						onToggleFilters={ () => setFiltersOpen( open => ! open ) }
					/>
					{ filtersOpen ? (
						<FilterBox
							services={ services.data ?? [] }
							serviceId={ state.serviceId }
							status={ state.status }
							date={ state.date }
							onService={ id => dispatch( { type: 'service', serviceId: id } ) }
							onStatus={ status => dispatch( { type: 'status', status } ) }
							onDate={ date => dispatch( { type: 'date', date } ) }
							onReset={ () => dispatch( { type: 'reset' } ) }
						/>
					) : (
						<FilterChips
							filters={ applied }
							onRemove={ key => {
								dispatch( { type: 'remove', key } );
								// The chip is gone: focus goes to the filter toggle.
								document.querySelector< HTMLElement >( '[aria-controls="sb-filter-box"]' )?.focus();
							} }
						/>
					) }
					{ agendaBody() }
					{ data.total > 0 && (
						<Pagination
							page={ state.page }
							lastPage={ lastPage }
							onChange={ page => dispatch( { type: 'page', page } ) }
							summary={ pageSummary( state.page, PER_PAGE, data.total, results.length ) }
							bordered
							className="sb-bk-footer px-0"
						/>
					) }
				</Panel>
				<WeekPanel
					week={ state.week }
					thisWeek={ weekOf( today, startOfWeek ) }
					today={ today }
					selectedDate={ state.date }
					highlightId={ highlightId }
					onSelectDay={ selectDay }
					onStep={ moveWeek }
					onToday={ () => selectDay( today ) }
					onJump={ date => dispatch( { type: 'date', date } ) }
					onHighlight={ setHighlightId }
				/>
			</div>
		);
	};

	return (
		<PageLayout
			title={ __( 'Bookings', 'solo-booking' ) }
			tile={ <DateTile date={ wallDate( today ) } locale={ siteLocale() } /> }
			summary={ data ? headerSummary( data.summary ) : undefined }
			preferenceRows="page"
			actions={
				data && ! calendarClear ? (
					<>
						<Button
							icon="download"
							disabled={ data.total === 0 && ! searchPending }
							loading={ exporter.isPending }
							onClick={ () => exporter.mutate( exportFilters ) }
						>
							{ __( 'Export CSV', 'solo-booking' ) }
						</Button>
						<Button variant="primary" icon="plus" onClick={ () => openNew() }>
							{ __( 'New booking', 'solo-booking' ) }
						</Button>
					</>
				) : undefined
			}
		>
			<div aria-busy={ retrying }>{ body() }</div>
			<BookingDialog
				bookingId={ viewing?.id ?? null }
				booking={ viewing ?? undefined }
				onClose={ closeBooking }
				onChanged={ changed }
				onCloseAutoFocus={ restoreFocus }
			/>
			<NewBookingDialog
				open={ creating !== null }
				prefill={ creating ?? undefined }
				onClose={ closeNew }
				onCreated={ booking => changed( { kind: 'created', booking } ) }
				onCloseAutoFocus={ restoreFocus }
			/>
		</PageLayout>
	);
};

export default Bookings;
