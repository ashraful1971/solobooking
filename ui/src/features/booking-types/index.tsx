import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import PageHeader from '@/components/molecules/PageHeader';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import Pagination from '@/components/molecules/Pagination';
import { EmptyState, ErrorState } from '@/components/molecules/StateViews';
import BookingTypeCard from './components/BookingTypeCard';
import BookingTypeModal from './components/BookingTypeModal';
import { useBookingTypes, useDeleteBookingType, useToggleBookingType } from './api';
import type { BookingType } from '@/types/api';

const BookingTypeCardSkeleton = () => (
	<div
		style={ {
			background: 'var(--sb-card)',
			borderRadius: 'var(--sb-radius)',
			boxShadow: 'var(--sb-shadow-sm)',
			border: '1px solid var(--sb-border)',
			overflow: 'hidden',
		} }
	>
		<Skeleton width="100%" height={ 4 } radius={ 0 } />
		<div style={ { padding: '18px 20px' } }>
			<div
				style={ {
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'flex-start',
					marginBottom: 10,
				} }
			>
				<div
					style={ { display: 'flex', flexDirection: 'column', gap: 6, flex: 1, paddingRight: 12 } }
				>
					<Skeleton width={ 120 } height={ 14 } />
					<Skeleton width="80%" height={ 11 } />
					<Skeleton width="60%" height={ 11 } />
				</div>
				<Skeleton width={ 36 } height={ 20 } radius={ 99 } />
			</div>
			<div style={ { display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' } }>
				<Skeleton width={ 58 } height={ 26 } radius={ 6 } />
				<Skeleton width={ 50 } height={ 26 } radius={ 6 } />
				<Skeleton width={ 80 } height={ 26 } radius={ 6 } />
			</div>
			<div
				style={ {
					display: 'flex',
					gap: 8,
					marginTop: 14,
					paddingTop: 14,
					borderTop: '1px solid var(--sb-border)',
				} }
			>
				<Skeleton width={ 60 } height={ 30 } radius={ 8 } />
				<Skeleton width={ 68 } height={ 30 } radius={ 8 } style={ { marginLeft: 'auto' } } />
			</div>
		</div>
	</div>
);

type ModalState = { type: BookingType | null } | null;

const BookingTypes = () => {
	const [ modal, setModal ] = useState< ModalState >( null );
	const [ page, setPage ] = useState( 1 );
	const { data, isPending, isError, error, refetch } = useBookingTypes( page );
	const deleteType = useDeleteBookingType();
	const toggleType = useToggleBookingType();

	const openCreate = () => setModal( { type: null } );
	const results = data?.results ?? [];
	const lastPage = data?.total && data?.limit ? Math.ceil( data.total / data.limit ) : 1;

	const renderBody = () => {
		if ( isPending ) {
			return (
				<div className="sb-grid-2" style={ { gap: 14 } }>
					{ [ 0, 1, 2, 3 ].map( i => (
						<BookingTypeCardSkeleton key={ i } />
					) ) }
				</div>
			);
		}
		if ( isError ) {
			return <ErrorState message={ error.message } onRetry={ refetch } />;
		}
		if ( results.length === 0 ) {
			return (
				<EmptyState
					icon="list"
					title={ __( 'No booking types yet', 'solo-booking' ) }
					description={ __(
						'Create your first booking type to start accepting appointments.',
						'solo-booking',
					) }
					action={
						<button type="button" className="sb-btn sb-btn-primary" onClick={ openCreate }>
							<Icon name="plus" size={ 14 } /> { __( 'Create Booking Type', 'solo-booking' ) }
						</button>
					}
				/>
			);
		}
		return (
			<>
				<div className="sb-grid-2" style={ { gap: 14 } }>
					{ results.map( ( type, i ) => (
						<BookingTypeCard
							key={ type.id }
							type={ type }
							colorIndex={ i }
							onEdit={ t => setModal( { type: t } ) }
							onDelete={ id => deleteType.mutate( id ) }
							onToggleActive={ t => toggleType.mutate( t ) }
						/>
					) ) }
				</div>
				<div style={ { marginTop: 12 } }>
					<Pagination page={ page } lastPage={ lastPage } onChange={ setPage } />
				</div>
			</>
		);
	};

	return (
		<div className="sb-page">
			<PageHeader
				eyebrow={ __( 'Services', 'solo-booking' ) }
				title={ __( 'Booking Types', 'solo-booking' ) }
				actions={
					<button type="button" className="sb-btn sb-btn-primary" onClick={ openCreate }>
						<Icon name="plus" size={ 15 } /> { __( 'New Booking Type', 'solo-booking' ) }
					</button>
				}
			/>

			{ renderBody() }

			{ modal && <BookingTypeModal record={ modal.type } onClose={ () => setModal( null ) } /> }
		</div>
	);
};

export default BookingTypes;
