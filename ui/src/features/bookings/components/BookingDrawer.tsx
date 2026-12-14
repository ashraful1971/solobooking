import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import type { ReactNode } from 'react';
import { formatDate, formatTime } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { useAllBookingTypes, useBookingTypeName } from '@/hooks/useBookingTypes';
import { useAnimatedClose } from '@/hooks/useAnimatedClose';
import Avatar from '@/components/atoms/Avatar';
import Badge from '@/components/atoms/Badge';
import Icon from '@/components/atoms/Icon';
import FormField from '@/components/molecules/FormField';
import Spinner from '@/components/atoms/Spinner';
import ConfirmDialog from '@/components/molecules/ConfirmDialog';
import type { Booking } from '@/types/api';
import SlotPicker from './SlotPicker';
import {
	useCancelBooking,
	useDeleteBooking,
	useUpdateBooking,
	type BookingFormValues,
} from '../api';

interface BookingDrawerProps {
	booking: Booking | null;
	onClose: () => void;
}

const CLOSE_MS = 200;

const toFormValues = ( booking: Booking ): BookingFormValues => ( {
	...booking,
	date: booking.start_local.substring( 0, 10 ),
	start_time: booking.end_local
		? `${ booking.start_local.substring( 11 ) }-${ booking.end_local.substring( 11 ) }`
		: booking.start_local.substring( 11 ),
} );

const Row = ( { label, value }: { label: string; value: ReactNode } ) => (
	<div style={ { display: 'flex', justifyContent: 'space-between', fontSize: 13.5, gap: 12 } }>
		<span style={ { color: 'var(--sb-muted)', flexShrink: 0 } }>{ label }</span>
		<span style={ { fontWeight: 500, textAlign: 'right' } }>{ value }</span>
	</div>
);

const BookingDrawer = ( { booking, onClose }: BookingDrawerProps ) => {
	// Remount per booking so the form always starts from the selected row.
	if ( ! booking ) {
		return null;
	}
	return <BookingDrawerPanel key={ booking.id } booking={ booking } onClose={ onClose } />;
};

const BookingDrawerPanel = ( { booking, onClose }: { booking: Booking; onClose: () => void } ) => {
	const [ mode, setMode ] = useState< 'view' | 'edit' >( 'view' );
	const [ inputs, setInputs ] = useState< BookingFormValues >( () => toFormValues( booking ) );
	const { isClosing, close } = useAnimatedClose( onClose, CLOSE_MS );
	const { data: bookingTypes = [] } = useAllBookingTypes();
	const bookingTypeName = useBookingTypeName();
	const update = useUpdateBooking();
	const cancel = useCancelBooking();
	const remove = useDeleteBooking();

	const handleChange = < K extends keyof BookingFormValues >(
		name: K,
		value: BookingFormValues[ K ],
	) => setInputs( prev => ( { ...prev, [ name ]: value } ) );

	const handleSave = () => {
		const isCancelling = inputs.status === 'cancelled' && booking.status !== 'cancelled';
		if ( isCancelling ) {
			cancel.mutate( booking.id, { onSuccess: close } );
			return;
		}
		update.mutate( inputs, { onSuccess: close } );
	};

	const isSaving = update.isPending || cancel.isPending;
	const backdropClass = isClosing ? 'sb-overlay-exit' : 'sb-overlay-enter';
	const drawerClass = isClosing ? 'sb-drawer-exit' : 'sb-drawer-enter';

	return (
		<>
			<button
				type="button"
				tabIndex={ -1 }
				aria-label={ __( 'Close', 'solo-booking' ) }
				className={ backdropClass }
				style={ {
					position: 'fixed',
					inset: 0,
					background: 'rgba(0,0,0,0.2)',
					border: 'none',
					cursor: 'default',
					zIndex: 50,
				} }
				onClick={ close }
			/>

			<div
				role="dialog"
				aria-modal="true"
				aria-label={ __( 'Booking Details', 'solo-booking' ) }
				className={ drawerClass }
				style={ {
					position: 'fixed',
					top: 'var(--wp-admin--admin-bar--height, 0px)',
					right: 0,
					bottom: 0,
					width: 400,
					maxWidth: '100vw',
					background: 'var(--sb-card)',
					boxShadow: '-4px 0 32px rgba(0,0,0,0.12)',
					overflow: 'auto',
					display: 'flex',
					flexDirection: 'column',
					zIndex: 51,
				} }
			>
				{ /* Header */ }
				<div
					style={ {
						padding: '22px 24px',
						borderBottom: '1px solid var(--sb-border)',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						flexShrink: 0,
					} }
				>
					<span style={ { fontWeight: 700, fontSize: 16 } }>
						{ mode === 'edit'
							? __( 'Edit Booking', 'solo-booking' )
							: __( 'Booking Details', 'solo-booking' ) }
					</span>
					<div style={ { display: 'flex', gap: 8, alignItems: 'center' } }>
						{ mode === 'view' && (
							<button
								type="button"
								onClick={ () => setMode( 'edit' ) }
								className="sb-btn sb-btn-ghost"
							>
								<Icon name="edit" size={ 13 } /> { __( 'Edit', 'solo-booking' ) }
							</button>
						) }
						<button
							type="button"
							aria-label={ __( 'Close', 'solo-booking' ) }
							onClick={ close }
							style={ {
								background: 'none',
								border: 'none',
								color: 'var(--sb-muted)',
								padding: 4,
								cursor: 'pointer',
								display: 'flex',
							} }
						>
							<Icon name="x" size={ 18 } />
						</button>
					</div>
				</div>

				{ /* Body */ }
				<div
					style={ { padding: '24px', display: 'flex', flexDirection: 'column', gap: 22, flex: 1 } }
				>
					{ /* Client info */ }
					<div style={ { display: 'flex', gap: 14, alignItems: 'center' } }>
						<Avatar name={ booking.name } size={ 52 } />
						<div>
							<div style={ { fontWeight: 700, fontSize: 17, marginBottom: 3 } }>
								{ booking.name }
							</div>
							{ booking.email && (
								<div style={ { fontSize: 13, color: 'var(--sb-muted)' } }>{ booking.email }</div>
							) }
							{ booking.phone && (
								<div style={ { fontSize: 13, color: 'var(--sb-muted)' } }>{ booking.phone }</div>
							) }
						</div>
					</div>

					{ mode === 'view' ? (
						<>
							<div
								style={ {
									background: 'var(--sb-bg)',
									borderRadius: 12,
									padding: '16px 18px',
									display: 'flex',
									flexDirection: 'column',
									gap: 14,
								} }
							>
								<Row
									label={ __( 'Service', 'solo-booking' ) }
									value={ bookingTypeName( booking ) }
								/>
								<Row
									label={ __( 'Date', 'solo-booking' ) }
									value={ formatDate( booking.start_local.substring( 0, 10 ) ) }
								/>
								<Row
									label={ __( 'Time', 'solo-booking' ) }
									value={ formatTime( booking.start_local.substring( 11, 19 ) ) }
								/>
								{ booking.end_local && (
									<Row
										label={ __( 'End', 'solo-booking' ) }
										value={ formatTime( booking.end_local.substring( 11, 19 ) ) }
									/>
								) }
								<Row
									label={ __( 'Amount', 'solo-booking' ) }
									value={ formatMoney( Number( booking.amount ?? 0 ) ) }
								/>
								{ booking.paid_amount !== undefined && (
									<Row
										label={ __( 'Paid', 'solo-booking' ) }
										value={ formatMoney( Number( booking.paid_amount ?? 0 ) ) }
									/>
								) }
								<Row
									label={ __( 'Status', 'solo-booking' ) }
									value={ <Badge status={ booking.status } /> }
								/>
							</div>

							{ booking.description && (
								<div>
									<div
										style={ {
											fontSize: 12,
											fontWeight: 600,
											color: 'var(--sb-muted)',
											textTransform: 'uppercase',
											letterSpacing: '0.04em',
											marginBottom: 8,
										} }
									>
										{ __( 'Notes', 'solo-booking' ) }
									</div>
									<div
										style={ {
											fontSize: 13.5,
											lineHeight: 1.6,
											background: 'var(--sb-bg)',
											borderRadius: 10,
											padding: '12px 14px',
										} }
									>
										{ booking.description }
									</div>
								</div>
							) }

							<div style={ { display: 'flex', gap: 10, marginTop: 'auto' } }>
								<ConfirmDialog
									title={ __( 'Delete this booking?', 'solo-booking' ) }
									description={ __( 'This action cannot be undone.', 'solo-booking' ) }
									confirmLabel={ __( 'Delete', 'solo-booking' ) }
									onConfirm={ () => remove.mutate( booking.id, { onSuccess: close } ) }
								>
									<button
										type="button"
										style={ {
											flex: 1,
											background: 'var(--sb-red-light)',
											border: 'none',
											borderRadius: 9,
											padding: '10px',
											fontSize: 13.5,
											fontWeight: 500,
											color: 'var(--sb-red)',
											cursor: 'pointer',
											fontFamily: 'inherit',
										} }
									>
										{ __( 'Delete', 'solo-booking' ) }
									</button>
								</ConfirmDialog>
							</div>
						</>
					) : (
						<>
							<div style={ { display: 'flex', flexDirection: 'column', gap: 16 } }>
								<FormField label={ __( 'Name', 'solo-booking' ) }>
									<input
										className="sb-input"
										value={ inputs.name ?? '' }
										onChange={ e => handleChange( 'name', e.target.value ) }
									/>
								</FormField>
								<FormField label={ __( 'Email', 'solo-booking' ) }>
									<input
										className="sb-input"
										type="email"
										value={ inputs.email ?? '' }
										onChange={ e => handleChange( 'email', e.target.value ) }
									/>
								</FormField>
								<FormField label={ __( 'Phone', 'solo-booking' ) }>
									<input
										className="sb-input"
										value={ inputs.phone ?? '' }
										onChange={ e => handleChange( 'phone', e.target.value ) }
									/>
								</FormField>
								<FormField label={ __( 'Notes', 'solo-booking' ) }>
									<textarea
										className="sb-input"
										value={ inputs.description ?? '' }
										onChange={ e => handleChange( 'description', e.target.value ) }
									/>
								</FormField>
								<FormField label={ __( 'Booking Type', 'solo-booking' ) }>
									<select
										className="sb-input"
										value={ inputs.booking_type_id ?? '' }
										onChange={ e => {
											handleChange( 'booking_type_id', Number( e.target.value ) );
											handleChange( 'start_time', '' );
										} }
									>
										{ bookingTypes.map( type => (
											<option key={ type.id } value={ type.id }>
												{ type.name }
											</option>
										) ) }
									</select>
								</FormField>
								{ inputs.booking_type_id && (
									<FormField label={ __( 'Date & Time', 'solo-booking' ) }>
										<SlotPicker
											bookingTypeId={ inputs.booking_type_id }
											date={ inputs.date }
											time={ inputs.start_time }
											onDateChange={ date => {
												handleChange( 'date', date );
												handleChange( 'start_time', '' );
											} }
											onTimeChange={ time => handleChange( 'start_time', time ) }
										/>
									</FormField>
								) }
								<FormField label={ __( 'Status', 'solo-booking' ) }>
									<select
										className="sb-input"
										value={ inputs.status }
										onChange={ e =>
											handleChange( 'status', e.target.value as Booking[ 'status' ] )
										}
									>
										<option value="pending">{ __( 'Pending', 'solo-booking' ) }</option>
										<option value="approved">{ __( 'Approved', 'solo-booking' ) }</option>
										<option value="cancelled">{ __( 'Cancelled', 'solo-booking' ) }</option>
									</select>
								</FormField>
							</div>

							<div style={ { display: 'flex', gap: 10 } }>
								<button
									type="button"
									className="sb-btn sb-btn-secondary"
									onClick={ () => setMode( 'view' ) }
								>
									{ __( 'Cancel', 'solo-booking' ) }
								</button>
								<button
									type="button"
									className="sb-btn sb-btn-primary"
									onClick={ handleSave }
									disabled={ isSaving || ! inputs.start_time }
									style={ { display: 'inline-flex', alignItems: 'center', gap: 8 } }
								>
									{ isSaving && <Spinner size={ 14 } color="#fff" /> }
									{ __( 'Save Changes', 'solo-booking' ) }
								</button>
							</div>
						</>
					) }
				</div>
			</div>
		</>
	);
};

export default BookingDrawer;
