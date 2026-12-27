import type { Dispatch, RefObject } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import CountBadge from '@/components/atoms/CountBadge';
import Panel from '@/components/atoms/Panel';
import Skeleton from '@/components/atoms/Skeleton';
import FilterChips, { type FilterChip } from '@/components/molecules/FilterChips';
import FilterTabs from '@/components/molecules/FilterTabs';
import Pagination, { rangeText } from '@/components/molecules/Pagination';
import SearchField from '@/components/molecules/SearchField';
import { sectionHeadingClasses } from '@/components/molecules/SectionHeading';
import SortHeader, { type SortColumn } from '@/components/molecules/SortHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/molecules/StateViews';
import { cn } from '@/lib/utils';
import type { PaymentRow as Row, PaymentSummary } from '@/types/api';
import type { usePayments } from '../api';
import {
	PER_PAGE,
	isFiltered,
	type FilterAction,
	type FilterState,
	type PaymentTab,
	type SortKey,
} from '../lib/filters';
import { countText } from '../lib/labels';
import PaymentRow from './PaymentRow';

interface PaymentsListProps {
	list: ReturnType< typeof usePayments >;
	totals: PaymentSummary | undefined;
	state: FilterState;
	dispatch: Dispatch< FilterAction >;
	/** The search term the list was loaded with. */
	search: string;
	applied: FilterChip< 'method' | 'bucket' >[];
	today: string;
	headingRef: RefObject< HTMLHeadingElement >;
	onOpen: ( payment: Row, from?: HTMLElement ) => void;
}

const sortColumns = (): SortColumn< SortKey >[] => [
	{ value: 'client', label: __( 'Client', 'solo-booking' ) },
	{ value: 'date', label: __( 'Date', 'solo-booking' ) },
	{ value: 'method', label: __( 'Method', 'solo-booking' ) },
	{ value: 'status', label: __( 'Status', 'solo-booking' ) },
	{ value: 'amount', label: __( 'Amount', 'solo-booking' ) },
];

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

// Reference: design-concepts/coast-v8/payments.html (#payments-list) and payments.js (renderList).
const PaymentsList = ( {
	list,
	totals,
	state,
	dispatch,
	search,
	applied,
	today,
	headingRef,
	onOpen,
}: PaymentsListProps ) => {
	const data = list.data;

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
				<SortHeader
					label={ __( 'Sort payments', 'solo-booking' ) }
					columns={ sortColumns() }
					className="sb-pay-grid sb-pay-labels"
					sort={ state.sort }
					direction={ state.direction }
					onSort={ sort => dispatch( { type: 'sort', sort } ) }
				/>
				<ul
					aria-label={ __( 'Payments', 'solo-booking' ) }
					aria-busy={ list.isFetching }
					className="sb-pay-list"
				>
					{ data.results.map( payment => (
						<PaymentRow key={ payment.id } payment={ payment } today={ today } onOpen={ onOpen } />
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

	return (
		<Panel
			id="sb-payments-list"
			padded={ false }
			aria-label={ __( 'Payments list', 'solo-booking' ) }
			className="scroll-mt-[110px] px-[var(--sb-inset)]"
		>
			<h2 ref={ headingRef } tabIndex={ -1 } className="sr-only">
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
			<FilterChips
				filters={ applied }
				onRemove={ key => {
					dispatch( { type: 'clear', key } );
					headingRef.current?.focus();
				} }
			/>
			{ listBody() }
		</Panel>
	);
};

export default PaymentsList;
