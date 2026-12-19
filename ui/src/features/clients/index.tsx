import { useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import PageLayout from '@/layout/PageLayout';
import PageMark from '@/components/atoms/PageMark';
import Avatar from '@/components/atoms/Avatar';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import { DataRow, DataTable } from '@/components/organisms/DataTable';
import Pagination from '@/components/molecules/Pagination';
import { EmptyState, ErrorState } from '@/components/molecules/StateViews';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDate } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import type { Client } from '@/types/api';
import ClientDrawer from './components/ClientDrawer';
import { useClients } from './api';

const TABLE_COLS =
	'minmax(0, 2fr) minmax(0, 1.2fr) minmax(56px, 0.6fr) minmax(112px, 1.2fr) minmax(88px, 0.9fr) 80px';
const MIN_TABLE_WIDTH = 640;
const SEARCH_DEBOUNCE_MS = 300;

const ellipsis = {
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
} as const;

const ClientRowSkeleton = () => (
	<DataRow>
		<div className="sb-cell-primary" style={ { display: 'flex', alignItems: 'center', gap: 10 } }>
			<Skeleton width={ 30 } height={ 30 } radius={ 15 } />
			<div style={ { display: 'flex', flexDirection: 'column', gap: 5 } }>
				<Skeleton width={ 100 } height={ 12 } />
				<Skeleton width={ 72 } height={ 10 } />
			</div>
		</div>
		<Skeleton className="sb-cell-full" width={ 90 } height={ 12 } />
		<Skeleton className="sb-cell-status" width={ 24 } height={ 12 } />
		<div className="sb-cell-when" style={ { display: 'flex', flexDirection: 'column', gap: 5 } }>
			<Skeleton width={ 72 } height={ 12 } />
			<Skeleton width={ 72 } height={ 10 } />
		</div>
		<Skeleton className="sb-cell-aside" width={ 40 } height={ 13 } />
		<Skeleton className="sb-cell-action" width={ 32 } height={ 28 } radius={ 6 } />
	</DataRow>
);

const dateOrDash = ( value: string | null ) =>
	value ? formatDate( value.substring( 0, 10 ) ) : '—';

const Clients = () => {
	const [ search, setSearch ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ selected, setSelected ] = useState< Client | null >( null );
	const debouncedSearch = useDebouncedValue( search, SEARCH_DEBOUNCE_MS );
	const { data, isPending, isError, error, refetch } = useClients( {
		page,
		search: debouncedSearch,
	} );

	const results = data?.results ?? [];
	const lastPage = data?.total && data?.limit ? Math.ceil( data.total / data.limit ) : 1;

	const renderRows = () => {
		if ( isPending ) {
			return [ 0, 1, 2, 3, 4, 5 ].map( i => <ClientRowSkeleton key={ i } /> );
		}
		if ( isError ) {
			return <ErrorState message={ error.message } onRetry={ refetch } />;
		}
		if ( results.length === 0 ) {
			return (
				<EmptyState
					icon="users"
					title={ __( 'No clients found', 'solo-booking' ) }
					description={
						debouncedSearch
							? __( 'Try a different search.', 'solo-booking' )
							: __( 'Clients appear here after their first booking.', 'solo-booking' )
					}
				/>
			);
		}
		return results.map( c => (
			<DataRow key={ c.email.toLowerCase() } onClick={ () => setSelected( c ) }>
				<div
					className="sb-cell-primary"
					style={ { display: 'flex', alignItems: 'center', gap: 10 } }
				>
					<Avatar name={ c.name } size="sm" />
					<div style={ { minWidth: 0 } }>
						<div style={ { fontWeight: 500, fontSize: 13.5, ...ellipsis } }>{ c.name }</div>
						<div style={ { fontSize: 11.5, color: 'var(--sb-muted)', ...ellipsis } }>
							{ c.email }
						</div>
					</div>
				</div>

				<div className="sb-cell-full" style={ { fontSize: 13, paddingRight: 16, ...ellipsis } }>
					{ c.phone || '—' }
				</div>

				<div className="sb-cell-status" style={ { fontSize: 13, fontWeight: 500 } }>
					<span className="sb-count-short">{ c.bookings_count }</span>
					<span className="sb-count-long">
						{ sprintf(
							/* translators: %d: number of bookings */
							_n( '%d booking', '%d bookings', c.bookings_count, 'solo-booking' ),
							c.bookings_count,
						) }
					</span>
				</div>

				<div className="sb-cell-when">
					<div style={ { fontSize: 13, fontWeight: 500 } }>{ dateOrDash( c.last_booking ) }</div>
					<div style={ { fontSize: 12, color: 'var(--sb-muted)' } }>
						{ __( 'Next:', 'solo-booking' ) } { dateOrDash( c.next_booking ) }
					</div>
				</div>

				<div className="sb-cell-aside" style={ { fontWeight: 600, fontSize: 13.5 } }>
					{ formatMoney( c.total_paid ) }
				</div>

				<div className="sb-cell-action" style={ { display: 'flex', gap: 6 } }>
					<button
						type="button"
						className="sb-icon-btn"
						aria-label={ __( 'View client', 'solo-booking' ) }
						onClick={ e => {
							e.stopPropagation();
							setSelected( c );
						} }
						style={ {
							background: 'none',
							border: '1px solid var(--sb-border)',
							borderRadius: 6,
							padding: '5px 8px',
							color: 'var(--sb-muted)',
							cursor: 'pointer',
							display: 'flex',
						} }
					>
						<Icon name="eye" size={ 13 } />
					</button>
				</div>
			</DataRow>
		) );
	};

	return (
		<PageLayout
			title={ __( 'Clients', 'solo-booking' ) }
			actions={
				<div
					className="sb-search-box"
					style={ {
						display: 'flex',
						alignItems: 'center',
						gap: 8,
						background: 'var(--sb-card)',
						border: '1px solid var(--sb-border)',
						borderRadius: 9,
						padding: '8px 14px',
						boxShadow: 'var(--sb-shadow-sm)',
					} }
				>
					<Icon name="search" size={ 14 } className="text-muted" />
					<input
						type="search"
						className="sb-search"
						value={ search }
						aria-label={ __( 'Search clients', 'solo-booking' ) }
						onChange={ e => {
							setSearch( e.target.value );
							setPage( 1 );
						} }
						placeholder={ __( 'Search clients…', 'solo-booking' ) }
						style={ {
							border: 'none',
							background: 'none',
							outline: 'none',
							fontSize: 13.5,
							color: 'var(--sb-text)',
							fontFamily: 'inherit',
						} }
					/>
				</div>
			}
			tile={ <PageMark name="clients" /> }
		>
			<div className="sb-page" style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
				<DataTable
					columns={ [
						__( 'Client', 'solo-booking' ),
						__( 'Phone', 'solo-booking' ),
						__( 'Bookings', 'solo-booking' ),
						__( 'Last booking', 'solo-booking' ),
						__( 'Total paid', 'solo-booking' ),
						'',
					] }
					template={ TABLE_COLS }
					minWidth={ MIN_TABLE_WIDTH }
					footer={
						<Pagination bordered page={ page } lastPage={ lastPage } onChange={ setPage } />
					}
				>
					{ renderRows() }
				</DataTable>

				<ClientDrawer client={ selected } onClose={ () => setSelected( null ) } />
			</div>
		</PageLayout>
	);
};

export default Clients;
