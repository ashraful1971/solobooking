import { useState, useEffect } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import useForm from '@/hooks/useForm';
import PageHeader from '@/components/molecules/PageHeader';
import TabBar from '@/components/molecules/TabBar';
import Avatar from '@/components/atoms/Avatar';
import Badge from '@/components/atoms/Badge';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import BookingDrawer, { type Booking } from './components/BookingDrawer';
import { convertTo12HourFormat, prettyDate } from '@/lib/utils';
import { formatMoney } from '@/lib/money';
import type { PaginatedResponse } from '@/types/api';

const getStatusTabs = () => [
	{ key: 'all', label: __( 'All', 'solo-booking' ) },
	{ key: 'approved', label: __( 'Confirmed', 'solo-booking' ) },
	{ key: 'pending', label: __( 'Pending', 'solo-booking' ) },
	{ key: 'cancelled', label: __( 'Cancelled', 'solo-booking' ) },
	{ key: 'rejected', label: __( 'Rejected', 'solo-booking' ) },
];

const TABLE_COLS = '2fr 1.5fr 1.2fr 0.8fr 0.9fr 80px';
const MIN_TABLE_WIDTH = 640;

// Bounded page-number window: first, last, current ± 2, with '…' for any gap —
// keeps the control compact regardless of how many total pages exist.
const paginationRange = ( current: number, last: number ): Array< number | '…' > => {
	const pages = new Set< number >( [
		1,
		last,
		current - 2,
		current - 1,
		current,
		current + 1,
		current + 2,
	] );
	const sorted = [ ...pages ].filter( p => p >= 1 && p <= last ).sort( ( a, b ) => a - b );

	const withEllipses: Array< number | '…' > = [];
	sorted.forEach( ( page, i ) => {
		if ( i > 0 && page - sorted[ i - 1 ] > 1 ) {
			withEllipses.push( '…' );
		}
		withEllipses.push( page );
	} );

	return withEllipses;
};

const BookingRowSkeleton = () => (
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
	</div>
);

const SEARCH_DEBOUNCE_MS = 300;

const Bookings = () => {
	const [ filter, setFilter ] = useState( 'all' );
	const [ search, setSearch ] = useState( '' );
	const [ debouncedSearch, setDebouncedSearch ] = useState( '' );
	const [ selected, setSelected ] = useState< Booking | null >( null );
	const [ currentPage, setCurrentPage ] = useState( 1 );
	const { data, get, destroy, isLoading } = useForm< PaginatedResponse< Booking > | null >( null );

	useEffect( () => {
		const timeout = setTimeout( () => setDebouncedSearch( search ), SEARCH_DEBOUNCE_MS );
		return () => clearTimeout( timeout );
	}, [ search ] );

	useEffect( () => {
		fetchData();
	}, [ currentPage, filter, debouncedSearch ] );

	const fetchData = () => {
		const params = new URLSearchParams( { page: String( currentPage ) } );
		if ( filter !== 'all' ) {
			params.set( 'status', filter );
		}
		if ( debouncedSearch ) {
			params.set( 'search', debouncedSearch );
		}
		get( `bookings?${ params.toString() }` );
	};

	const handleDelete = ( id: number ) =>
		destroy( `bookings/${ id }`, { successCallback: fetchData } );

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

	return (
		<div className="sb-page" style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
			<PageHeader
				eyebrow={ __( 'Manage', 'solo-booking' ) }
				title={ __( 'Bookings', 'solo-booking' ) }
				actions={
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
							value={ search }
							onChange={ e => {
								setSearch( e.target.value );
								setCurrentPage( 1 );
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
				}
			/>

			<div className="sb-tabbar-wrap">
				<TabBar
					tabs={ tabsWithCounts }
					active={ filter }
					onChange={ ( k: string ) => {
						setFilter( k );
						setCurrentPage( 1 );
					} }
				/>
			</div>

			{ /* Table card */ }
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
								__( 'Client', 'solo-booking' ),
								__( 'Service', 'solo-booking' ),
								__( 'Date & Time', 'solo-booking' ),
								__( 'Amount', 'solo-booking' ),
								__( 'Status', 'solo-booking' ),
								'',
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
							[ 0, 1, 2, 3, 4, 5 ].map( i => <BookingRowSkeleton key={ i } /> )
						) : results.length === 0 ? (
							<div
								style={ {
									padding: '48px 20px',
									textAlign: 'center',
									color: 'var(--sb-muted)',
									fontSize: 14,
								} }
							>
								{ __( 'No bookings found', 'solo-booking' ) }
							</div>
						) : (
							results.map( ( b, i ) => (
								<div
									key={ b.id }
									onClick={ () => setSelected( b ) }
									style={ {
										display: 'grid',
										gridTemplateColumns: TABLE_COLS,
										padding: '14px 20px',
										borderBottom: i < results.length - 1 ? '1px solid var(--sb-border)' : 'none',
										cursor: 'pointer',
										transition: 'background 0.12s',
										alignItems: 'center',
									} }
									onMouseEnter={ e => {
										( e.currentTarget as HTMLDivElement ).style.background = 'rgba(0,0,0,0.015)';
									} }
									onMouseLeave={ e => {
										( e.currentTarget as HTMLDivElement ).style.background = '';
									} }
								>
									<div style={ { display: 'flex', alignItems: 'center', gap: 10 } }>
										<Avatar name={ b.name } size={ 30 } />
										<div style={ { minWidth: 0 } }>
											<div
												style={ {
													fontWeight: 500,
													fontSize: 13.5,
													overflow: 'hidden',
													textOverflow: 'ellipsis',
													whiteSpace: 'nowrap',
												} }
											>
												{ b.name }
											</div>
											{ b.email && (
												<div
													style={ {
														fontSize: 11.5,
														color: 'var(--sb-muted)',
														overflow: 'hidden',
														textOverflow: 'ellipsis',
														whiteSpace: 'nowrap',
													} }
												>
													{ b.email as string }
												</div>
											) }
										</div>
									</div>

									<div
										style={ {
											fontSize: 13,
											color: 'var(--sb-text)',
											overflow: 'hidden',
											textOverflow: 'ellipsis',
											whiteSpace: 'nowrap',
										} }
									>
										{ ( b.booking_type as string ) ??
											sprintf(
												/* translators: %d: booking type id, shown when the type's name can't be resolved */
												__( 'Type #%d', 'solo-booking' ),
												b.booking_type_id,
											) }
									</div>

									<div>
										<div style={ { fontSize: 13, fontWeight: 500 } }>
											{ prettyDate( b.start_local.substring( 0, 10 ) ) }
										</div>
										<div style={ { fontSize: 12, color: 'var(--sb-muted)' } }>
											{ convertTo12HourFormat( b.start_local.substring( 11, 19 ) ) }
										</div>
									</div>

									<div style={ { fontWeight: 600, fontSize: 13.5 } }>
										{ formatMoney( Number( b.amount ?? 0 ) ) }
									</div>

									<div>
										<Badge status={ b.status } />
									</div>

									<div style={ { display: 'flex', gap: 6 } }>
										<button
											type="button"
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
								</div>
							) )
						) }
					</div>
				</div>

				{ /* Pagination */ }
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
						{ paginationRange( currentPage, lastPage ).map( ( page, i ) =>
							page === '…' ? (
								<span
									key={ `ellipsis-${ i }` }
									style={ {
										width: 32,
										textAlign: 'center',
										color: 'var(--sb-muted)',
										fontSize: 13,
									} }
								>
									…
								</span>
							) : (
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
							),
						) }
					</div>
				) }
			</div>

			<BookingDrawer
				booking={ selected }
				onClose={ () => setSelected( null ) }
				onSuccess={ fetchData }
				onDelete={ handleDelete }
			/>
		</div>
	);
};

export default Bookings;
