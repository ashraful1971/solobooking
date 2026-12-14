import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import PageHeader from '@/components/molecules/PageHeader';
import Badge from '@/components/atoms/Badge';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import { DataRow, DataTable } from '@/components/molecules/DataTable';
import Pagination from '@/components/molecules/Pagination';
import { EmptyState, ErrorState } from '@/components/molecules/StateViews';
import { formatDate } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { usePayments } from './api';

const TABLE_COLS = '2fr 1.2fr 1fr 0.9fr 1.2fr';
const MIN_TABLE_WIDTH = 560;

const PaymentRowSkeleton = () => (
	<div
		style={ {
			display: 'grid',
			gridTemplateColumns: TABLE_COLS,
			padding: '14px 20px',
			borderBottom: '1px solid var(--sb-border)',
			alignItems: 'center',
		} }
	>
		<div style={ { display: 'flex', alignItems: 'center', gap: 10 } }>
			<Skeleton width={ 32 } height={ 32 } radius={ 8 } />
			<Skeleton width={ 130 } height={ 12 } />
		</div>
		<Skeleton width={ 60 } height={ 12 } />
		<Skeleton width={ 48 } height={ 14 } />
		<Skeleton width={ 64 } height={ 22 } radius={ 99 } />
		<Skeleton width={ 88 } height={ 12 } />
	</div>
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
			<DataRow key={ p.id } template={ TABLE_COLS }>
				<div style={ { display: 'flex', alignItems: 'center', gap: 10 } }>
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
						<Icon name="card" size={ 14 } stroke="var(--sb-teal)" />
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

				<div style={ { fontSize: 13, textTransform: 'capitalize' } }>{ p.method }</div>
				<div style={ { fontWeight: 600, fontSize: 14 } }>
					{ formatMoney( Number( p.amount ?? 0 ) ) }
				</div>
				<div>
					<Badge status={ p.status } />
				</div>
				<div style={ { fontSize: 13, color: 'var(--sb-muted)' } }>
					{ formatDate( p.created_at ) }
				</div>
			</DataRow>
		) );
	};

	return (
		<div className="sb-page" style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
			<PageHeader
				eyebrow={ __( 'Transactions', 'solo-booking' ) }
				title={ __( 'Payments', 'solo-booking' ) }
			/>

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
				footer={ <Pagination bordered page={ page } lastPage={ lastPage } onChange={ setPage } /> }
			>
				{ renderRows() }
			</DataTable>
		</div>
	);
};

export default Payments;
