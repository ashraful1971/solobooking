import { __ } from '@wordpress/i18n';
import Panel from '@/components/atoms/Panel';
import Skeleton from '@/components/atoms/Skeleton';
import { ErrorState, LoadingState } from '@/components/molecules/StateViews';
import type { PaymentRow } from '@/types/api';
import type { usePaymentSummary } from '../api';
import type { FilterAction, FilterState } from '../lib/filters';
import CashToCollect from './CashToCollect';
import ReceivedPanel from './ReceivedPanel';

interface PaymentsSideProps {
	summary: ReturnType< typeof usePaymentSummary >;
	state: FilterState;
	today: string;
	/** Filters the list from a chart bar, a method or the cash panel. */
	onFilter: ( action: FilterAction ) => void;
	onOpen: ( payment: PaymentRow, from?: HTMLElement ) => void;
}

const SideSkeleton = ( { label, height }: { label: string; height: number } ) => (
	<LoadingState label={ label }>
		<Panel padded={ false } aria-busy="true">
			<Skeleton width="100%" height={ height } radius={ 0 } />
		</Panel>
	</LoadingState>
);

const PaymentsSide = ( { summary, state, today, onFilter, onOpen }: PaymentsSideProps ) => {
	const totals = summary.data;

	const received = () => {
		if ( totals ) {
			return (
				<ReceivedPanel
					summary={ totals }
					bucket={ state.bucket }
					method={ state.method }
					onBucket={ bucket => onFilter( { type: 'bucket', bucket } ) }
					onMethod={ method => onFilter( { type: 'method', method } ) }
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

	return (
		<div className="sb-pay-side">
			{ received() }
			{ totals ? (
				<CashToCollect
					cash={ totals.cash_to_collect }
					today={ today }
					onOpen={ onOpen }
					onViewAll={ () => onFilter( { type: 'cashList' } ) }
				/>
			) : (
				! summary.isError && (
					<SideSkeleton label={ __( 'Loading cash to collect…', 'solo-booking' ) } height={ 180 } />
				)
			) }
		</div>
	);
};

export default PaymentsSide;
