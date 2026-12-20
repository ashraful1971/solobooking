import { useEffect, useState } from '@wordpress/element';
import { useSearchParams } from 'react-router';
import { __ } from '@wordpress/i18n';
import PageLayout from '@/layout/PageLayout';
import DateTile from '@/components/atoms/DateTile';
import FilterTabs from '@/components/molecules/FilterTabs';
import Avatar from '@/components/atoms/Avatar';
import StatusBadge from '@/components/molecules/StatusBadge';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import { DataRow, DataTable } from '@/components/organisms/DataTable';
import Pagination from '@/components/molecules/Pagination';
import { EmptyState, ErrorState } from '@/components/molecules/StateViews';
import { useBookingTypeName } from '@/hooks/useBookingTypes';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDate, formatTime, siteLocale } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import type { Booking } from '@/types/api';
import BookingDrawer from './components/BookingDrawer';
import NewBookingDrawer from './components/NewBookingDrawer';
import { useBookings, useExportBookings } from './api';

const getStatusTabs = () => [
	{ value: 'all', label: __( 'All', 'solo-booking' ) },
	{ value: 'approved', label: __( 'Confirmed', 'solo-booking' ) },
	{ value: 'pending', label: __( 'Pending', 'solo-booking' ) },
	{ value: 'cancelled', label: __( 'Cancelled', 'solo-booking' ) },
	{ value: 'rejected', label: __( 'Rejected', 'solo-booking' ) },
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
	<DataRow>
		<div className="sb-cell-primary" style={ { display: 'flex', alignItems: 'center', gap: 10 } }>
			<Skeleton width={ 30 } height={ 30 } radius={ 15 } />
			<div style={ { display: 'flex', flexDirection: 'column', gap: 5 } }>
				<Skeleton width={ 100 } height={ 12 } />
				<Skeleton width={ 72 } height={ 10 } />
			</div>
		</div>
		<Skeleton className="sb-cell-full" width={ 90 } height={ 12 } />
		<div className="sb-cell-when" style={ { display: 'flex', flexDirection: 'column', gap: 5 } }>
			<Skeleton width={ 72 } height={ 12 } />
			<Skeleton width={ 52 } height={ 10 } />
		</div>
		<Skeleton className="sb-cell-aside" width={ 40 } height={ 13 } />
		<Skeleton className="sb-cell-status" width={ 64 } height={ 22 } radius={ 99 } />
		<Skeleton className="sb-cell-action" width={ 32 } height={ 28 } radius={ 6 } />
	</DataRow>
);

const Bookings = () => {
	const [ filter, setFilter ] = useState( 'all' );
	const [ search, setSearch ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ selected, setSelected ] = useState< Booking | null >( null );
	const [ isAdding, setIsAdding ] = useState( false );
	const [ params, setParams ] = useSearchParams();

	// "Add a booking" from the first-booking view lands here with ?new=1.
	useEffect( () => {
		if ( params.get( 'new' ) === '1' ) {
			setIsAdding( true );
			setParams( {}, { replace: true } );
		}
	}, [] ); // eslint-disable-line react-hooks/exhaustive-deps
	const bookingTypeName = useBookingTypeName();
	const debouncedSearch = useDebouncedValue( search, SEARCH_DEBOUNCE_MS );
	const { data, isPending, isError, error, refetch } = useBookings( {
		page,
		status: filter,
		search: debouncedSearch,
	} );

	const exportBookings = useExportBookings();

	const results = data?.results ?? [];
	const lastPage = data?.total && data?.limit ? Math.ceil( data.total / data.limit ) : 1;
	const counts = data?.counts ?? {};

	const tabsWithCounts = getStatusTabs().map( t => ( {
		...t,
		count:
			t.value === 'all'
				? Object.values( counts ).reduce( ( sum, n ) => sum + n, 0 )
				: counts[ t.value ] ?? 0,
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
			<DataRow key={ b.id } onClick={ () => setSelected( b ) }>
				<div
					className="sb-cell-primary"
					style={ { display: 'flex', alignItems: 'center', gap: 10 } }
				>
					<Avatar name={ b.name } size="sm" />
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
					className="sb-cell-full"
					title={ bookingTypeName( b ) }
					style={ { fontSize: 13, color: 'var(--sb-text)', paddingRight: 16, ...ellipsis } }
				>
					{ bookingTypeName( b ) }
				</div>

				<div className="sb-cell-when">
					<div style={ { fontSize: 13, fontWeight: 500 } }>
						{ formatDate( b.start_local.substring( 0, 10 ) ) }
					</div>
					<div style={ { fontSize: 12, color: 'var(--sb-muted)' } }>
						{ formatTime( b.start_local.substring( 11, 19 ) ) }
					</div>
				</div>

				<div className="sb-cell-aside" style={ { fontWeight: 600, fontSize: 13.5 } }>
					{ formatMoney( b.amount ) }
				</div>

				<div className="sb-cell-status">
					<StatusBadge status={ b.status } />
				</div>

				<div className="sb-cell-action" style={ { display: 'flex', gap: 6 } }>
					<button
						type="button"
						className="sb-icon-btn"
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
		<PageLayout
			title={ __( 'Bookings', 'solo-booking' ) }
			actions={
				<>
					<button
						type="button"
						className="sb-btn sb-btn-secondary"
						disabled={ exportBookings.isPending }
						onClick={ () => exportBookings.mutate( { status: filter, search: debouncedSearch } ) }
					>
						<Icon name="download" size={ 14 } /> { __( 'Export CSV', 'solo-booking' ) }
					</button>
					<button
						type="button"
						className="sb-btn sb-btn-primary"
						onClick={ () => setIsAdding( true ) }
					>
						<Icon name="plus" size={ 14 } /> { __( 'New Booking', 'solo-booking' ) }
					</button>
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
								fontFamily: 'inherit',
							} }
						/>
					</div>
				</>
			}
			tile={ <DateTile date={ new Date() } locale={ siteLocale() } /> }
		>
			<div className="sb-page" style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
				<div className="sb-tabbar-wrap">
					<FilterTabs
						label={ __( 'Booking status', 'solo-booking' ) }
						items={ tabsWithCounts }
						value={ filter }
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
					footer={
						<Pagination bordered page={ page } lastPage={ lastPage } onChange={ setPage } />
					}
				>
					{ renderRows() }
				</DataTable>

				<BookingDrawer
					booking={ results.find( b => b.id === selected?.id ) ?? selected }
					onClose={ () => setSelected( null ) }
				/>
				{ isAdding && <NewBookingDrawer onClose={ () => setIsAdding( false ) } /> }
			</div>
		</PageLayout>
	);
};

export default Bookings;
