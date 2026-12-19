import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import FormField from '@/components/molecules/FormField';
import Drawer from '@/components/organisms/Drawer';
import Spinner from '@/components/atoms/Spinner';
import Switch from '@/components/atoms/Switch';
import { useAllBookingTypes } from '@/hooks/useBookingTypes';
import { depositCents, formatMoney } from '@/lib/money';
import SlotPicker from './SlotPicker';
import { useCreateBooking, type NewBookingValues } from '../api';
import { slotStart } from '../payment';
import { validateNewBooking, type NewBookingErrors } from '../validation';

interface Props {
	onClose: () => void;
}

const fieldGroup = { display: 'flex', flexDirection: 'column', gap: 6 } as const;

const errorStyle = { fontSize: 12, color: 'var(--sb-red)', margin: 0 } as const;

const FieldError = ( { message }: { message?: string } ) =>
	message ? (
		<p role="alert" style={ errorStyle }>
			{ message }
		</p>
	) : null;

const choiceStyle = ( selected: boolean ) =>
	( {
		flex: 1,
		fontSize: 13,
		fontWeight: 500,
		padding: '9px 10px',
		borderRadius: 8,
		border: selected ? '2px solid var(--sb-accent)' : '1px solid var(--sb-border)',
		background: selected ? 'var(--sb-accent-light)' : 'var(--sb-bg)',
		color: selected ? 'var(--sb-accent-dark)' : 'var(--sb-muted)',
		cursor: 'pointer',
		fontFamily: 'inherit',
	} ) as const;

const initialValues = (): Partial< NewBookingValues > => ( {
	name: '',
	email: '',
	phone: '',
	description: '',
	date: '',
	start_time: '',
	payment_status: 'unpaid',
	notify_customer: true,
} );

const NewBookingDrawer = ( { onClose }: Props ) => (
	<Drawer
		open
		onOpenChange={ open => ! open && onClose() }
		title={ __( 'New Booking', 'solo-booking' ) }
	>
		<NewBookingForm onDone={ onClose } />
	</Drawer>
);

const NewBookingForm = ( { onDone }: { onDone: () => void } ) => {
	const { data: services = [], isPending } = useAllBookingTypes();
	const [ values, setValues ] = useState( initialValues );
	const [ errors, setErrors ] = useState< NewBookingErrors >( {} );
	const create = useCreateBooking();

	const active = services.filter( service => service.active !== false );
	const service = active.find( item => item.id === values.booking_type_id );
	const payable = service
		? depositCents( service.price, service.deposit_type ?? undefined, service.deposit_amount ?? 0 )
		: 0;

	const set = < K extends keyof NewBookingValues >( key: K, value: NewBookingValues[ K ] ) => {
		create.reset();
		setErrors( current => ( { ...current, [ key ]: undefined } ) );
		setValues( current => ( { ...current, [ key ]: value } ) );
	};

	const submit = () => {
		const found = validateNewBooking( values );
		setErrors( found );
		if ( Object.keys( found ).length > 0 ) {
			return;
		}
		const booking = values as NewBookingValues;
		create.mutate(
			{
				...booking,
				name: booking.name.trim(),
				email: booking.email.trim(),
				phone: booking.phone.trim(),
				start_time: slotStart( booking.start_time ),
				payment_status: payable > 0 ? booking.payment_status : 'unpaid',
			},
			{ onSuccess: onDone },
		);
	};

	return (
		<form
			noValidate
			onSubmit={ e => {
				e.preventDefault();
				submit();
			} }
			style={ { padding: 24, display: 'flex', flexDirection: 'column', gap: 18, flex: 1 } }
		>
			<div style={ fieldGroup }>
				<FormField label={ __( 'Service', 'solo-booking' ) } required>
					<select
						className="sb-input"
						value={ values.booking_type_id ?? '' }
						disabled={ isPending }
						aria-invalid={ !! errors.booking_type_id }
						onChange={ e => {
							set( 'booking_type_id', Number( e.target.value ) );
							setValues( current => ( { ...current, date: '', start_time: '' } ) );
						} }
					>
						<option value="">{ __( 'Choose a service', 'solo-booking' ) }</option>
						{ active.map( item => (
							<option key={ item.id } value={ item.id }>
								{ item.name }
							</option>
						) ) }
					</select>
				</FormField>
				<FieldError message={ errors.booking_type_id } />
			</div>

			{ ! isPending && active.length === 0 && (
				<p style={ { fontSize: 13, color: 'var(--sb-muted)', margin: 0 } }>
					{ __( 'Add a service first, then you can book clients in.', 'solo-booking' ) }
				</p>
			) }

			{ service && (
				<div style={ fieldGroup }>
					<FormField label={ __( 'Date & time', 'solo-booking' ) } required>
						<SlotPicker
							key={ service.id }
							bookingTypeId={ service.id }
							date={ values.date }
							time={ values.start_time }
							onDateChange={ date => {
								set( 'start_time', '' );
								set( 'date', date );
							} }
							onTimeChange={ time => set( 'start_time', time ) }
						/>
					</FormField>
					<FieldError message={ errors.start_time } />
				</div>
			) }

			<div style={ fieldGroup }>
				<FormField label={ __( 'Name', 'solo-booking' ) } required>
					<input
						className="sb-input"
						autoComplete="off"
						value={ values.name }
						aria-invalid={ !! errors.name }
						onChange={ e => set( 'name', e.target.value ) }
					/>
				</FormField>
				<FieldError message={ errors.name } />
			</div>

			<div style={ fieldGroup }>
				<FormField label={ __( 'Email', 'solo-booking' ) } required>
					<input
						className="sb-input"
						type="email"
						autoComplete="off"
						value={ values.email }
						aria-invalid={ !! errors.email }
						onChange={ e => set( 'email', e.target.value ) }
					/>
				</FormField>
				<FieldError message={ errors.email } />
			</div>

			<div style={ fieldGroup }>
				<FormField label={ __( 'Phone', 'solo-booking' ) } required>
					<input
						className="sb-input"
						type="tel"
						autoComplete="off"
						value={ values.phone }
						aria-invalid={ !! errors.phone }
						onChange={ e => set( 'phone', e.target.value ) }
					/>
				</FormField>
				<FieldError message={ errors.phone } />
			</div>

			<FormField label={ __( 'Notes (optional)', 'solo-booking' ) }>
				<textarea
					className="sb-input"
					rows={ 3 }
					value={ values.description }
					onChange={ e => set( 'description', e.target.value ) }
				/>
			</FormField>

			{ payable > 0 && (
				<FormField
					label={ sprintf(
						/* translators: %s: amount due, e.g. "$50.00" */
						__( 'Payment (%s due)', 'solo-booking' ),
						formatMoney( payable ),
					) }
				>
					<div role="group" style={ { display: 'flex', gap: 8 } }>
						<button
							type="button"
							aria-pressed={ values.payment_status === 'unpaid' }
							style={ choiceStyle( values.payment_status === 'unpaid' ) }
							onClick={ () => set( 'payment_status', 'unpaid' ) }
						>
							{ __( 'Not paid yet', 'solo-booking' ) }
						</button>
						<button
							type="button"
							aria-pressed={ values.payment_status === 'paid' }
							style={ choiceStyle( values.payment_status === 'paid' ) }
							onClick={ () => set( 'payment_status', 'paid' ) }
						>
							{ __( 'Paid in cash', 'solo-booking' ) }
						</button>
					</div>
				</FormField>
			) }

			<div
				style={ {
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'center',
					gap: 12,
				} }
			>
				<div>
					<div style={ { fontWeight: 600, fontSize: 13.5 } }>
						{ __( 'Email the client', 'solo-booking' ) }
					</div>
					<div style={ { fontSize: 12, color: 'var(--sb-muted)' } }>
						{ __( 'Send them a confirmation with a link to manage it.', 'solo-booking' ) }
					</div>
				</div>
				<Switch
					labelHidden
					label={ __( 'Email the client', 'solo-booking' ) }
					checked={ values.notify_customer ?? true }
					onCheckedChange={ value => set( 'notify_customer', value ) }
				/>
			</div>

			<div aria-live="assertive">
				{ create.isError && (
					<p role="alert" style={ { ...errorStyle, fontSize: 13 } }>
						{ create.error.message }
					</p>
				) }
			</div>

			<div style={ { display: 'flex', gap: 10, marginTop: 'auto' } }>
				<button type="button" className="sb-btn sb-btn-secondary" onClick={ onDone }>
					{ __( 'Cancel', 'solo-booking' ) }
				</button>
				<button type="submit" className="sb-btn sb-btn-primary" disabled={ create.isPending }>
					{ create.isPending && <Spinner size={ 14 } /> }
					{ __( 'Add booking', 'solo-booking' ) }
				</button>
			</div>
		</form>
	);
};

export default NewBookingDrawer;
