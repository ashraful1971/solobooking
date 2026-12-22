import { useEffect, useReducer, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { useNavigate, useSearchParams } from 'react-router';
import Button from '@/components/atoms/Button';
import CountBadge from '@/components/atoms/CountBadge';
import PageMark from '@/components/atoms/PageMark';
import Panel from '@/components/atoms/Panel';
import Skeleton from '@/components/atoms/Skeleton';
import FilterTabs from '@/components/molecules/FilterTabs';
import Pagination, { rangeText } from '@/components/molecules/Pagination';
import SearchField from '@/components/molecules/SearchField';
import { sectionHeadingClasses } from '@/components/molecules/SectionHeading';
import { EmptyState, ErrorState, LoadingState } from '@/components/molecules/StateViews';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import PageLayout from '@/layout/PageLayout';
import { businessToday } from '@/lib/dates';
import { useReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { BookingDialog } from '@/shared/booking-editor';
import type { PaymentRow as Row } from '@/types/api';
import { usePaymentSummary, usePayments, useExportPayments } from './api';
import ActiveFilters, { type ActiveFilter } from './components/ActiveFilters';
import CashToCollect from './components/CashToCollect';
import CustomRangeDialog from './components/CustomRangeDialog';
import PaymentDialog from './components/PaymentDialog';
import PaymentRow from './components/PaymentRow';
import PaymentSortHeader from './components/PaymentSortHeader';
import PeriodMenu from './components/PeriodMenu';
import ReceivedPanel, { countText } from './components/ReceivedPanel';
import { bucketLabel } from './lib/chart';
import {
	PER_PAGE,
	clampPage,
	exportParams,
	initialFilters,
	isFiltered,
	listParams,
	reduceFilters,
	type PaymentTab,
} from './lib/filters';
import { periodFromSearch, periodParams, rangeLabel } from './lib/period';
import { methodLabel } from './lib/state';
import './payments.css';

const SEARCH_DEBOUNCE_MS = 300;

const RowSkeleton = () => (
	<div className="flex h-[var(--client-height)] items-center gap-[14px] border-t border-row-divider first:border-0">
		<Skeleton width={ 37 } height={ 37 } radius="50%" />
		<div className="grid flex-1 gap-2">
			<Skeleton width="40%" height={ 12 } />
			<Skeleton width="28%" height={ 10 } />
		</div>
		<Skeleton width={ 64 } height={ 22 } radius={ 99 } />
		<Skeleton width={ 48 } height={ 14 } />
	</div>
);

const SideSkeleton = ( { label, height }: { label: string; height: number } ) => (
	<LoadingState label={ label }>
		<Panel padded={ false } aria-busy="true">
			<Skeleton width="100%" height={ height } radius={ 0 } />
		</Panel>
	</LoadingState>
);

const tabItems = ( pending: number ) => [
	{ value: 'all' as const, label: __( 'All', 'solo-booking' ) },
	{ value: 'completed' as const, label: __( 'Paid', 'solo-booking' ) },
	{
		value: 'pending' as const,
		label: __( 'Pending', 'solo-booking' ),
		badge:
			pending > 0 ? (
				<CountBadge
					count={ pending }
					className="h-[19px] min-w-[19px] text-[11.5px] font-[610] max-[375px]:h-[15px] max-[375px]:min-w-[15px] max-[375px]:text-[10px]"
				/>
			) : undefined,
	},
	{ value: 'refunded' as const, label: __( 'Refunded', 'solo-booking' ) },
	{ value: 'rejected' as const, label: __( 'Failed', 'solo-booking' ) },
];

// Reference: design-concepts/coast-v8/payments.html, payments.js, payments.css.
const Payments = () => {
	const [ searchParams ] = useSearchParams();
	const navigate = useNavigate();
	const [ state, dispatch ] = useReducer( reduceFilters, undefined, () =>
		initialFilters( periodFromSearch( searchParams ) ),
	);
	const typed = state.search.trim();
	const search = useDebouncedValue( typed, SEARCH_DEBOUNCE_MS );
	const list = usePayments( listParams( state, search ) );
	const summary = usePaymentSummary( periodParams( state.period ) );
	const exporter = useExportPayments();
	const reducedMotion = useReducedMotion();

	const [ selected, setSelected ] = useState< Row | null >( null );
	const [ bookingId, setBookingId ] = useState< number | null >( null );
	const [ customOpen, setCustomOpen ] = useState( false );
	const opener = useRef< HTMLElement | null >( null );
	const periodTrigger = useRef< HTMLButtonElement >( null );
	const listHeading = useRef< HTMLHeadingElement >( null );

	const data = list.data;
	const totals = summary.data;
	const today =
		data?.today ?? totals?.period.today ?? businessToday( window.soloBooking?.business_tz );
	const rows = data?.results ?? [];

	// A change that emptied the current page steps back to the last one.
	const stepBack =
		data && ! list.isPlaceholderData ? clampPage( state.page, rows.length, data.total ) : null;
	useEffect( () => {
		if ( stepBack ) {
			dispatch( { type: 'page', page: stepBack } );
		}
	}, [ stepBack ] );

	const fromSide = ( action: Parameters< typeof dispatch >[ 0 ] ) => {
		dispatch( action );
		if ( window.innerWidth <= 1000 ) {
			document.getElementById( 'sb-payments-list' )?.scrollIntoView( {
				block: 'start',
				behavior: reducedMotion ? 'auto' : 'smooth',
			} );
		}
	};

	const open = ( payment: Row, from?: HTMLElement ) => {
		opener.current = from ?? null;
		setSelected( payment );
	};

	const restoreFocus = ( event: Event ) => {
		event.preventDefault();
		const target = opener.current;
		const row = target?.dataset.payment
			? document.querySelector< HTMLElement >( `[data-payment="${ target.dataset.payment }"]` )
			: null;
		( target?.isConnected ? target : row ?? listHeading.current )?.focus();
	};

	const applied: ActiveFilter[] = [
		...( state.method ? [ { key: 'method' as const, label: methodLabel( state.method ) } ] : [] ),
		...( state.bucket ? [ { key: 'bucket' as const, label: bucketLabel( state.bucket ) } ] : [] ),
	];

	const listBody = () => {
		if ( ! data ) {
			return list.isError ? (
				<ErrorState
					title={ __( "We couldn't load payments", 'solo-booking' ) }
					onRetry={ () => list.refetch() }
				/>
			) : (
				<LoadingState label={ __( 'Loading payments…', 'solo-booking' ) }>
					<div className="pt-3 pb-4">
						{ Array.from( { length: 5 }, ( _, i ) => (
							<RowSkeleton key={ i } />
						) ) }
					</div>
				</LoadingState>
			);
		}
		if ( data.total === 0 ) {
			const emptyPeriod = totals?.counts.all === 0 && ! isFiltered( state, search );
			return emptyPeriod ? (
				<EmptyState
					icon="calendar"
					title={ __( 'No payments in this period', 'solo-booking' ) }
					description={ __( 'Choose a different date range.', 'solo-booking' ) }
					action={
						<Button onClick={ () => dispatch( { type: 'period', period: { key: 'all' } } ) }>
							{ __( 'Show all dates', 'solo-booking' ) }
						</Button>
					}
				/>
			) : (
				<EmptyState
					icon="search"
					title={ __( 'No matching payments', 'solo-booking' ) }
					description={ __( 'Try a different search or clear the filters.', 'solo-booking' ) }
					action={
						<Button onClick={ () => dispatch( { type: 'reset' } ) }>
							{ __( 'Clear filters', 'solo-booking' ) }
						</Button>
					}
				/>
			);
		}
		const lastPage = Math.max( 1, Math.ceil( data.total / PER_PAGE ) );
		const page = Math.min( state.page, lastPage );
		return (
			<>
				<PaymentSortHeader
					sort={ state.sort }
					direction={ state.direction }
					onSort={ sort => dispatch( { type: 'sort', sort } ) }
				/>
				<ul
					aria-label={ __( 'Payments', 'solo-booking' ) }
					aria-busy={ list.isFetching }
					className="sb-pay-list"
				>
					{ rows.map( payment => (
						<PaymentRow key={ payment.id } payment={ payment } today={ today } onOpen={ open } />
					) ) }
				</ul>
				<Pagination
					page={ page }
					lastPage={ lastPage }
					onChange={ next => dispatch( { type: 'page', page: next } ) }
					summary={
						data.total > PER_PAGE
							? sprintf(
									/* translators: %s: item range, e.g. "1–7 of 18" */
									__( '%s payments', 'solo-booking' ),
									rangeText( page, PER_PAGE, data.total ),
							  )
							: countText( data.total )
					}
					bordered
					className="sb-pay-footer px-0"
				/>
			</>
		);
	};

	const received = () => {
		if ( totals ) {
			return (
				<ReceivedPanel
					summary={ totals }
					bucket={ state.bucket }
					method={ state.method }
					onBucket={ bucket => fromSide( { type: 'bucket', bucket } ) }
					onMethod={ method => fromSide( { type: 'method', method } ) }
				/>
			);
		}
		if ( summary.isError ) {
			return (
				<Panel as="aside" aria-label={ __( 'Payments received', 'solo-booking' ) }>
					<ErrorState
						title={ __( "We couldn't load the totals", 'solo-booking' ) }
						onRetry={ () => summary.refetch() }
					/>
				</Panel>
			);
		}
		return <SideSkeleton label={ __( 'Loading totals…', 'solo-booking' ) } height={ 420 } />;
	};

	const side = () => (
		<div className="sb-pay-side">
			{ received() }
			{ totals ? (
				<CashToCollect
					cash={ totals.cash_to_collect }
					today={ today }
					onOpen={ open }
					onViewAll={ () => fromSide( { type: 'cashList' } ) }
				/>
			) : (
				! summary.isError && (
					<SideSkeleton label={ __( 'Loading cash to collect…', 'solo-booking' ) } height={ 180 } />
				)
			) }
		</div>
	);

	const body = () => {
		if ( totals && ! totals.has_any ) {
			return (
				<Panel>
					<EmptyState
						icon="card"
						title={ __( 'No payments yet', 'solo-booking' ) }
						description={ __(
							'Payments appear here when clients pay online or you record a cash payment.',
							'solo-booking',
						) }
						action={
							<>
								<Button onClick={ () => navigate( '/settings?tab=payments' ) }>
									{ __( 'Payment settings', 'solo-booking' ) }
								</Button>
								<Button variant="primary" onClick={ () => navigate( '/bookings' ) }>
									{ __( 'View bookings', 'solo-booking' ) }
								</Button>
							</>
						}
					/>
				</Panel>
			);
		}
		return (
			<div className="sb-payments">
				<Panel
					id="sb-payments-list"
					padded={ false }
					aria-label={ __( 'Payments list', 'solo-booking' ) }
					className="scroll-mt-[110px] px-[var(--sb-inset)]"
				>
					<h2 ref={ listHeading } tabIndex={ -1 } className="sr-only">
						{ __( 'Payments list', 'solo-booking' ) }
					</h2>
					<div
						className={ cn(
							sectionHeadingClasses(),
							'mt-0 min-h-[var(--strip)] max-[760px]:flex-wrap max-[760px]:gap-y-0 max-[760px]:pb-3',
						) }
					>
						<FilterTabs< PaymentTab >
							label={ __( 'Payment status', 'solo-booking' ) }
							value={ state.tab }
							onChange={ tab => dispatch( { type: 'tab', tab } ) }
							items={ tabItems( totals?.counts.pending ?? 0 ) }
							className="gap-x-[clamp(16px,1.7vw,26px)] self-stretch max-[1250px]:gap-x-[14px] max-[1250px]:[&>button]:gap-1 max-[1250px]:[&>button]:text-[13px] max-[760px]:h-[47px] max-[760px]:w-full max-[530px]:justify-between max-[530px]:gap-x-0 max-[530px]:[&>button]:text-[12px] max-[375px]:[&>button]:text-[11px]"
						/>
						<SearchField
							value={ state.search }
							onChange={ value => dispatch( { type: 'search', search: value } ) }
							label={ __( 'Search by client, service, method or reference', 'solo-booking' ) }
							placeholder={ __( 'Search payments', 'solo-booking' ) }
							className="max-[760px]:w-full min-[1001px]:max-[1100px]:[&_input]:w-[158px] min-[1001px]:max-[1100px]:[&_input]:text-[11.5px] max-[760px]:[&_input]:w-full"
						/>
					</div>
					<ActiveFilters
						filters={ applied }
						onClear={ key => {
							dispatch( { type: 'clear', key } );
							listHeading.current?.focus();
						} }
					/>
					{ listBody() }
				</Panel>
				{ side() }
			</div>
		);
	};

	const range = totals ? rangeLabel( totals.period.start, totals.period.end ) : '';
	return (
		<PageLayout
			title={ __( 'Payments', 'solo-booking' ) }
			tile={ <PageMark name="payments" /> }
			summary={ totals ? `${ range } · ${ countText( totals.counts.all ) }` : undefined }
			preferenceRows="page"
			actions={
				<>
					<PeriodMenu
						ref={ periodTrigger }
						period={ state.period }
						onPreset={ key => dispatch( { type: 'period', period: { key } } ) }
						onCustom={ () => setCustomOpen( true ) }
					/>
					<Button
						variant="primary"
						icon="download"
						disabled={ ! data || data.total === 0 }
						loading={ exporter.isPending }
						onClick={ () => exporter.mutate( exportParams( state, typed ) ) }
						className="max-[530px]:gap-[5px] max-[530px]:px-[9px] max-[530px]:text-[12px]"
					>
						{ __( 'Export CSV', 'solo-booking' ) }
					</Button>
				</>
			}
		>
			{ body() }
			<PaymentDialog
				payment={ selected }
				onClose={ () => setSelected( null ) }
				onViewBooking={ payment => {
					setSelected( null );
					setBookingId( payment.booking?.id ?? null );
				} }
				onCloseAutoFocus={ event => {
					if ( bookingId === null ) {
						restoreFocus( event );
					} else {
						event.preventDefault();
					}
				} }
			/>
			<BookingDialog
				bookingId={ bookingId }
				onClose={ () => setBookingId( null ) }
				onCloseAutoFocus={ restoreFocus }
			/>
			<CustomRangeDialog
				open={ customOpen }
				from={ state.period.key === 'custom' ? state.period.from : totals?.period.start ?? today }
				to={ state.period.key === 'custom' ? state.period.to : totals?.period.end ?? today }
				today={ today }
				onClose={ () => setCustomOpen( false ) }
				onApply={ ( from, to ) => {
					setCustomOpen( false );
					dispatch( { type: 'period', period: { key: 'custom', from, to } } );
				} }
				onCloseAutoFocus={ event => {
					event.preventDefault();
					periodTrigger.current?.focus();
				} }
			/>
		</PageLayout>
	);
};

export default Payments;
