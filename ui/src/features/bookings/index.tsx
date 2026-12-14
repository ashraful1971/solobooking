import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import PageHeader from '@/components/molecules/PageHeader';
import TabBar from '@/components/molecules/TabBar';
import Avatar from '@/components/atoms/Avatar';
import Badge from '@/components/atoms/Badge';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import { DataRow, DataTable } from '@/components/molecules/DataTable';
import Pagination from '@/components/molecules/Pagination';
import { EmptyState, ErrorState } from '@/components/molecules/StateViews';
import { useBookingTypeName } from '@/hooks/useBookingTypes';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDate, formatTime } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import type { Booking } from '@/types/api';
import BookingDrawer from './components/BookingDrawer';
import NewBookingDrawer from './components/NewBookingDrawer';
import { useBookings } from './api';

const getStatusTabs = () => [
	{ key: 'all', label: __( 'All', 'solo-booking' ) },
	{ key: 'approved', label: __( 'Confirmed', 'solo-booking' ) },
	{ key: 'pending', label: __( 'Pending', 'solo-booking' ) },
	{ key: 'cancelled', label: __( 'Cancelled', 'solo-booking' ) },
	{ key: 'rejected', label: __( 'Rejected', 'solo-booking' ) },
];

const TABLE_COLS =
	'minmax(0, 2fr) minmax(0, 1.5fr) minmax(112px, 1.2fr) minmax(64px, 0.8fr) minmax(88px, 0.9fr) 80px';
const MIN_TABLE_WIDTH = 640;
const SEARCH_DEBOUNCE_MS = 300;

const ellipsis = {
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
} as const;

const BookingRowSkeleton = () => (
	<DataRow template={ TABLE_COLS }>
		<div style={ { display: 'flex', alignItems: 'center', gap: 10 } }>
			<Skeleton width={ 30 } height={ 30 } radius={ 15 } />
			<div style={ { display: 'flex', flexDirection: 'column', gap: 5 } }>
				<Skeleton width={ 100 } height={ 12 } />
				<Skeleton width={ 72 } height={ 10 } />
			</div>
		</div>
		<Skeleton width={ 90 } height={ 12 } />
		<div style={ { display: 'flex', flexDirection: 'column', gap: 5 } }>
			<Skeleton width={ 72 } height={ 12 } />
			<Skeleton width={ 52 } height={ 10 } />
		</div>
		<Skeleton width={ 40 } height={ 13 } />
		<Skeleton width={ 64 } height={ 22 } radius={ 99 } />
		<Skeleton width={ 32 } height={ 28 } radius={ 6 } />
	</DataRow>
);

const Bookings = () => {
	const [ filter, setFilter ] = useState( 'all' );
	const [ search, setSearch ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ selected, setSelected ] = useState< Booking | null >( null );
	const [ isAdding, setIsAdding ] = useState( false );
	const bookingTypeName = useBookingTypeName();
	const debouncedSearch = useDebouncedValue( search, SEARCH_DEBOUNCE_MS );
	const { data, isPending, isError, error, refetch } = useBookings( {
		page,
		status: filter,
		search: debouncedSearch,
	} );

	const results = data?.results ?? [];
	const lastPage = data?.total && data?.limit ? Math.ceil( data.total / data.limit ) : 1;
	const counts = data?.counts ?? {};

	const tabsWithCounts = getStatusTabs().map( t => ( {
		...t,
		count:
			t.key === 'all'
				? Object.values( counts ).reduce( ( sum, n ) => sum + n, 0 )
				: counts[ t.key ] ?? 0,
	} ) );

	const renderRows = () => {
		if ( isPending ) {
			return [ 0, 1, 2, 3, 4, 5 ].map( i => <BookingRowSkeleton key={ i } /> );
		}
		if ( isError ) {
			return <ErrorState message={ error.message } onRetry={ refetch } />;
		}
		if ( results.length === 0 ) {
			return (
				<EmptyState
					icon="calendar"
					title={ __( 'No bookings found', 'solo-booking' ) }
					description={
						filter === 'all' && ! debouncedSearch
							? __(
									'New bookings will show up here as clients book with you. You can also add one yourself.',
									'solo-booking',
							  )
							: __( 'Try a different filter or search.', 'solo-booking' )
					}
				/>
			);
		}
		return results.map( b => (
			<DataRow key={ b.id } template={ TABLE_COLS } onClick={ () => setSelected( b ) }>
				<div style={ { display: 'flex', alignItems: 'center', gap: 10 } }>
					<Avatar name={ b.name } size={ 30 } />
					<div style={ { minWidth: 0 } }>
						<div style={ { fontWeight: 500, fontSize: 13.5, ...ellipsis } }>{ b.name }</div>
						{ b.email && (
							<div style={ { fontSize: 11.5, color: 'var(--sb-muted)', ...ellipsis } }>
								{ b.email }
							</div>
						) }
					</div>
				</div>

				<div
					title={ bookingTypeName( b ) }
					style={ { fontSize: 13, color: 'var(--sb-text)', paddingRight: 16, ...ellipsis } }
				>
					{ bookingTypeName( b ) }
				</div>

				<div>
					<div style={ { fontSize: 13, fontWeight: 500 } }>
						{ formatDate( b.start_local.substring( 0, 10 ) ) }
					</div>
					<div style={ { fontSize: 12, color: 'var(--sb-muted)' } }>
						{ formatTime( b.start_local.substring( 11, 19 ) ) }
					</div>
				</div>

				<div style={ { fontWeight: 600, fontSize: 13.5 } }>{ formatMoney( b.amount ) }</div>

				<div>
					<Badge status={ b.status } />
				</div>

				<div style={ { display: 'flex', gap: 6 } }>
					<button
						type="button"
						aria-label={ __( 'View booking', 'solo-booking' ) }
						onClick={ e => {
							e.stopPropagation();
							setSelected( b );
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
						<Icon name="edit" size={ 13 } />
					</button>
				</div>
			</DataRow>
		) );
	};

	return (
		<div className="sb-page" style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
			<PageHeader
				eyebrow={ __( 'Manage', 'solo-booking' ) }
				title={ __( 'Bookings', 'solo-booking' ) }
				actions={
					<>
						<button
							type="button"
							className="sb-btn sb-btn-primary"
							onClick={ () => setIsAdding( true ) }
						>
							<Icon name="plus" size={ 14 } /> { __( 'New Booking', 'solo-booking' ) }
						</button>
						<div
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
							<Icon name="search" size={ 14 } stroke="var(--sb-muted)" />
							<input
								type="search"
								value={ search }
								aria-label={ __( 'Search bookings', 'solo-booking' ) }
								onChange={ e => {
									setSearch( e.target.value );
									setPage( 1 );
								} }
								placeholder={ __( 'Search bookings…', 'solo-booking' ) }
								style={ {
									border: 'none',
									background: 'none',
									outline: 'none',
									fontSize: 13.5,
									color: 'var(--sb-text)',
									width: 180,
									fontFamily: 'inherit',
								} }
							/>
						</div>
					</>
				}
			/>

			<div className="sb-tabbar-wrap">
				<TabBar
					tabs={ tabsWithCounts }
					active={ filter }
					onChange={ ( k: string ) => {
						setFilter( k );
						setPage( 1 );
					} }
				/>
			</div>

			<DataTable
				columns={ [
					__( 'Client', 'solo-booking' ),
					__( 'Service', 'solo-booking' ),
					__( 'Date & Time', 'solo-booking' ),
					__( 'Amount', 'solo-booking' ),
					__( 'Status', 'solo-booking' ),
					'',
				] }
				template={ TABLE_COLS }
				minWidth={ MIN_TABLE_WIDTH }
				footer={ <Pagination bordered page={ page } lastPage={ lastPage } onChange={ setPage } /> }
			>
				{ renderRows() }
			</DataTable>

			<BookingDrawer
				booking={ results.find( b => b.id === selected?.id ) ?? selected }
				onClose={ () => setSelected( null ) }
			/>
			{ isAdding && <NewBookingDrawer onClose={ () => setIsAdding( false ) } /> }
		</div>
	);
};

export default Bookings;
