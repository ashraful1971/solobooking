import { useState, useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import useForm from '@/hooks/useForm';
import PageHeader from '@/components/molecules/PageHeader';
import Badge from '@/components/atoms/Badge';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import { prettyDate } from '@/lib/utils';
import type { PaginatedResponse } from '@/types/api';
import { formatMoney } from '@/lib/money';

interface Payment {
	id: number;
	transaction_id: string;
	method: string;
	amount: string | number;
	status: string;
	created_at: string;
	[ key: string ]: unknown;
}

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
	const [ currentPage, setCurrentPage ] = useState( 1 );
	const { data, get, isLoading } = useForm< PaginatedResponse< Payment > | null >( null );

	useEffect( () => {
		get( `payments?page=${ currentPage }` );
	}, [ currentPage ] );

	const results = data?.results ?? [];
	const lastPage = data?.total && data?.limit ? Math.ceil( data.total / data.limit ) : 1;

	return (
		<div className="sb-page" style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
			<PageHeader
				eyebrow={ __( 'Transactions', 'solo-booking' ) }
				title={ __( 'Payments', 'solo-booking' ) }
			/>

			<div
				style={ {
					background: 'var(--sb-card)',
					borderRadius: 'var(--sb-radius)',
					boxShadow: 'var(--sb-shadow-sm)',
					border: '1px solid var(--sb-border)',
					overflow: 'hidden',
				} }
			>
				<div className="sb-table-scroll">
					<div style={ { minWidth: MIN_TABLE_WIDTH } }>
						{ /* Table header */ }
						<div
							style={ {
								display: 'grid',
								gridTemplateColumns: TABLE_COLS,
								padding: '11px 20px',
								borderBottom: '1px solid var(--sb-border)',
								background: 'rgba(0,0,0,0.02)',
							} }
						>
							{ [
								__( 'Transaction ID', 'solo-booking' ),
								__( 'Method', 'solo-booking' ),
								__( 'Amount', 'solo-booking' ),
								__( 'Status', 'solo-booking' ),
								__( 'Date', 'solo-booking' ),
							].map( h => (
								<span
									key={ h }
									style={ {
										fontSize: 11.5,
										fontWeight: 600,
										color: 'var(--sb-muted)',
										textTransform: 'uppercase',
										letterSpacing: '0.04em',
									} }
								>
									{ h }
								</span>
							) ) }
						</div>

						{ /* Rows */ }
						{ isLoading && results.length === 0 ? (
							[ 0, 1, 2, 3, 4, 5 ].map( i => <PaymentRowSkeleton key={ i } /> )
						) : results.length === 0 ? (
							<EmptyPayments />
						) : (
							results.map( ( p, i ) => (
								<div
									key={ p.id }
									style={ {
										display: 'grid',
										gridTemplateColumns: TABLE_COLS,
										padding: '14px 20px',
										borderBottom: i < results.length - 1 ? '1px solid var(--sb-border)' : 'none',
										alignItems: 'center',
										transition: 'background 0.12s',
									} }
									onMouseEnter={ e => {
										( e.currentTarget as HTMLDivElement ).style.background = 'rgba(0,0,0,0.015)';
									} }
									onMouseLeave={ e => {
										( e.currentTarget as HTMLDivElement ).style.background = '';
									} }
								>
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
										{ prettyDate( p.created_at ) }
									</div>
								</div>
							) )
						) }
					</div>
				</div>

				{ lastPage > 1 && (
					<div
						style={ {
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'flex-end',
							gap: 8,
							padding: '12px 20px',
							borderTop: '1px solid var(--sb-border)',
						} }
					>
						{ Array.from( { length: lastPage }, ( _, i ) => i + 1 ).map( page => (
							<button
								key={ page }
								type="button"
								onClick={ () => setCurrentPage( page ) }
								style={ {
									width: 32,
									height: 32,
									borderRadius: 8,
									border: '1px solid var(--sb-border)',
									background: currentPage === page ? 'var(--sb-accent)' : 'var(--sb-card)',
									color: currentPage === page ? '#fff' : 'var(--sb-text)',
									fontWeight: 500,
									fontSize: 13,
									cursor: 'pointer',
									fontFamily: 'inherit',
								} }
							>
								{ page }
							</button>
						) ) }
					</div>
				) }
			</div>
		</div>
	);
};

const EmptyPayments = () => (
	<div
		style={ {
			display: 'flex',
			flexDirection: 'column',
			alignItems: 'center',
			justifyContent: 'center',
			padding: '64px 20px',
			gap: 12,
			textAlign: 'center',
		} }
	>
		<div
			style={ {
				width: 48,
				height: 48,
				borderRadius: 12,
				background: 'var(--sb-teal-light)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
			} }
		>
			<Icon name="card" size={ 22 } stroke="var(--sb-teal)" />
		</div>
		<div style={ { fontWeight: 600, fontSize: 15 } }>
			{ __( 'No payments yet', 'solo-booking' ) }
		</div>
		<div style={ { fontSize: 13.5, color: 'var(--sb-muted)' } }>
			{ __( 'Payments will appear here once clients complete checkout.', 'solo-booking' ) }
		</div>
	</div>
);

export default Payments;
