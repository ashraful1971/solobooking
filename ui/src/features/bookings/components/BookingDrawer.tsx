import { useState, useEffect, useRef } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { formatMoney } from '@/lib/money';
import useForm from '@/hooks/useForm';
import useFetchBookingTypes from '@/hooks/useFetchBookingTypes';
import Avatar from '@/components/atoms/Avatar';
import Badge from '@/components/atoms/Badge';
import Icon from '@/components/atoms/Icon';
import FormField from '@/components/molecules/FormField';
import Spinner from '@/components/atoms/Spinner';
import SelectInput from '@/components/SelectInput';
import CalenderInput from '@/components/CalenderInput';
import { convertTo12HourFormat, prettyDate } from '@/lib/utils';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import { api } from '@/lib/api';
import { toast } from '@/components/ui/use-toast';

interface Booking {
	id: number;
	name: string;
	phone?: string;
	email?: string;
	description?: string;
	booking_type_id?: number;
	booking_type?: string;
	start_local: string;
	end_local?: string;
	status: string;
	amount: string | number;
	paid_amount?: string | number;
	[ key: string ]: unknown;
}

interface BookingDrawerProps {
	booking: Booking | null;
	onClose: () => void;
	onSuccess: () => void;
	onDelete?: ( id: number ) => void;
}

const CLOSE_MS = 200;

const BookingDrawer = ( { booking, onClose, onSuccess, onDelete }: BookingDrawerProps ) => {
	const [ mode, setMode ] = useState< 'view' | 'edit' >( 'view' );
	const [ isClosing, setIsClosing ] = useState( false );
	const { data: inputs, setData, put, isLoading } = useForm< Partial< Booking > >( booking ?? {} );
	const { bookingTypes } = useFetchBookingTypes();
	const timer = useRef< ReturnType< typeof setTimeout > | null >( null );

	useEffect( () => {
		const formData = booking
			? {
					...booking,
					date: booking.start_local?.substring( 0, 10 ),
					start_time:
						booking.start_local && booking.end_local
							? `${ booking.start_local.substring( 11 ) }-${ booking.end_local.substring( 11 ) }`
							: booking.start_local?.substring( 11 ),
			  }
			: {};
		setData( formData );
		setMode( 'view' );
		setIsClosing( false );
	}, [ booking?.id ] );

	useEffect( () => {
		return () => {
			if ( timer.current ) {
				clearTimeout( timer.current );
			}
		};
	}, [] );

	const close = () => {
		if ( isClosing ) {
			return;
		}
		setIsClosing( true );
		timer.current = setTimeout( onClose, CLOSE_MS );
	};

	if ( ! booking ) {
		return null;
	}

	const handleChange = ( name: string, value: unknown ) =>
		setData( prev => ( { ...prev, [ name ]: value } ) );

	const handleSave = async () => {
		// Cancelling must go through the dedicated endpoint so the status guard runs
		// and the cancellation email/hook fires — a plain PUT with status would skip
		// both. Close on save so the drawer never shows a stale pre-save snapshot.
		if ( inputs.status === 'cancelled' && booking.status !== 'cancelled' ) {
			try {
				await api.patch( `bookings/${ booking.id }/cancel` );
				toast( { title: __( 'Booking cancelled', 'solo-booking' ) } );
				onSuccess();
				close();
			} catch ( e ) {
				toast( {
					variant: 'destructive',
					title: __( "Couldn't cancel", 'solo-booking' ),
					description: e instanceof Error ? e.message : '',
				} );
			}
			return;
		}
		put( `bookings/${ booking.id }`, {
			successCallback: () => {
				onSuccess();
				close();
			},
		} );
	};

	const backdropClass = isClosing ? 'sb-overlay-exit' : 'sb-overlay-enter';
	const drawerClass = isClosing ? 'sb-drawer-exit' : 'sb-drawer-enter';

	const Row = ( { label, value }: { label: string; value: React.ReactNode } ) => (
		<div style={ { display: 'flex', justifyContent: 'space-between', fontSize: 13.5, gap: 12 } }>
			<span style={ { color: 'var(--sb-muted)', flexShrink: 0 } }>{ label }</span>
			<span style={ { fontWeight: 500, textAlign: 'right' } }>{ value }</span>
		</div>
	);

	return (
		<>
			{ /* Backdrop */ }
			<div
				className={ backdropClass }
				style={ { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.2)', zIndex: 50 } }
				onClick={ close }
			/>

			{ /* Drawer */ }
			<div
				className={ drawerClass }
				style={ {
					position: 'fixed',
					top: 0,
					right: 0,
					width: 400,
					height: '100%',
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
									value={
										booking.booking_type ??
										sprintf(
											/* translators: %d: booking type id, shown when the type's name can't be resolved */
											__( 'Type #%d', 'solo-booking' ),
											booking.booking_type_id,
										)
									}
								/>
								<Row
									label={ __( 'Date', 'solo-booking' ) }
									value={ prettyDate( booking.start_local.substring( 0, 10 ) ) }
								/>
								<Row
									label={ __( 'Time', 'solo-booking' ) }
									value={ convertTo12HourFormat( booking.start_local.substring( 11, 19 ) ) }
								/>
								{ booking.end_local && (
									<Row
										label={ __( 'End', 'solo-booking' ) }
										value={ convertTo12HourFormat( booking.end_local.substring( 11, 19 ) ) }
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
								{ onDelete && (
									<ConfirmationDialog
										title={ __( 'Delete this booking?', 'solo-booking' ) }
										description={ __( 'This action cannot be undone.', 'solo-booking' ) }
										actionCallback={ () => {
											onDelete( booking.id );
											close();
										} }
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
									</ConfirmationDialog>
								) }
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
								<SelectInput
									label={ __( 'Booking Type', 'solo-booking' ) }
									name="booking_type_id"
									value={ inputs.booking_type_id }
									options={ bookingTypes }
									onChange={ handleChange }
								/>
								{ inputs.booking_type_id && (
									<CalenderInput
										label={ __( 'Date & Time', 'solo-booking' ) }
										name="date"
										time_name="start_time"
										value={ inputs.date as string }
										time_value={ inputs.start_time as string }
										bookingType={ inputs.booking_type_id }
										onChange={ handleChange }
									/>
								) }
								<SelectInput
									label={ __( 'Status', 'solo-booking' ) }
									name="status"
									value={ inputs.status }
									options={ [
										{ id: 'pending', name: __( 'Pending', 'solo-booking' ) },
										{ id: 'approved', name: __( 'Approved', 'solo-booking' ) },
										{ id: 'cancelled', name: __( 'Cancelled', 'solo-booking' ) },
									] }
									onChange={ handleChange }
								/>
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
									disabled={ isLoading }
									style={ { display: 'inline-flex', alignItems: 'center', gap: 8 } }
								>
									{ isLoading && <Spinner size={ 14 } color="#fff" /> }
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

export type { Booking };
export default BookingDrawer;
