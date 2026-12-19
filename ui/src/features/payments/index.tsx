import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import PageLayout from '@/layout/PageLayout';
import PageMark from '@/components/atoms/PageMark';
import StatusBadge from '@/components/molecules/StatusBadge';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import { DataRow, DataTable } from '@/components/organisms/DataTable';
import Pagination from '@/components/molecules/Pagination';
import { EmptyState, ErrorState } from '@/components/molecules/StateViews';
import { formatDate } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { usePayments } from './api';

const TABLE_COLS = '2fr 1.2fr 1fr 0.9fr 1.2fr';
const MIN_TABLE_WIDTH = 560;

const PaymentRowSkeleton = () => (
	<DataRow>
		<div className="sb-cell-primary" style={ { display: 'flex', alignItems: 'center', gap: 10 } }>
			<Skeleton width={ 32 } height={ 32 } radius={ 8 } />
			<Skeleton width={ 130 } height={ 12 } />
		</div>
		<Skeleton className="sb-cell-full" width={ 60 } height={ 12 } />
		<Skeleton className="sb-cell-aside" width={ 48 } height={ 14 } />
		<Skeleton className="sb-cell-status" width={ 64 } height={ 22 } radius={ 99 } />
		<Skeleton className="sb-cell-when" width={ 88 } height={ 12 } />
	</DataRow>
);

const Payments = () => {
	const [ page, setPage ] = useState( 1 );
	const { data, isPending, isError, error, refetch } = usePayments( page );

	const results = data?.results ?? [];
	const lastPage = data?.total && data?.limit ? Math.ceil( data.total / data.limit ) : 1;

	const renderRows = () => {
		if ( isPending ) {
			return [ 0, 1, 2, 3, 4, 5 ].map( i => <PaymentRowSkeleton key={ i } /> );
		}
		if ( isError ) {
			return <ErrorState message={ error.message } onRetry={ refetch } />;
		}
		if ( results.length === 0 ) {
			return (
				<EmptyState
					icon="card"
					title={ __( 'No payments yet', 'solo-booking' ) }
					description={ __(
						'Payments will appear here once clients complete checkout.',
						'solo-booking',
					) }
				/>
			);
		}
		return results.map( p => (
			<DataRow key={ p.id }>
				<div
					className="sb-cell-primary"
					style={ { display: 'flex', alignItems: 'center', gap: 10 } }
				>
					<div
						style={ {
							width: 32,
							height: 32,
							borderRadius: 8,
							background: 'var(--sb-teal-light)',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							flexShrink: 0,
						} }
					>
						<Icon name="card" size={ 14 } className="text-accent" />
					</div>
					<span
						style={ {
							fontSize: 13,
							fontWeight: 500,
							fontFamily: 'monospace',
							letterSpacing: '0.02em',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
						} }
					>
						{ p.transaction_id || '—' }
					</span>
				</div>

				<div className="sb-cell-full" style={ { fontSize: 13, textTransform: 'capitalize' } }>
					{ p.method }
				</div>
				<div className="sb-cell-aside" style={ { fontWeight: 600, fontSize: 14 } }>
					{ formatMoney( p.amount ) }
				</div>
				<div className="sb-cell-status">
					<StatusBadge status={ p.status } />
				</div>
				<div className="sb-cell-when" style={ { fontSize: 13, color: 'var(--sb-muted)' } }>
					{ formatDate( p.created_at ) }
				</div>
			</DataRow>
		) );
	};

	return (
		<PageLayout title={ __( 'Payments', 'solo-booking' ) } tile={ <PageMark name="payments" /> }>
			<div className="sb-page" style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
				<DataTable
					columns={ [
						__( 'Transaction ID', 'solo-booking' ),
						__( 'Method', 'solo-booking' ),
						__( 'Amount', 'solo-booking' ),
						__( 'Status', 'solo-booking' ),
						__( 'Date', 'solo-booking' ),
					] }
					template={ TABLE_COLS }
					minWidth={ MIN_TABLE_WIDTH }
					footer={
						<Pagination bordered page={ page } lastPage={ lastPage } onChange={ setPage } />
					}
				>
					{ renderRows() }
				</DataTable>
			</div>
		</PageLayout>
	);
};

export default Payments;
