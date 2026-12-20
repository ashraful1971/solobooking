import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import FormField from '@/components/molecules/FormField';
import Spinner from '@/components/atoms/Spinner';
import { useAnimatedClose } from '@/hooks/useAnimatedClose';
import { formatDuration } from '@/lib/format';
import { centsToDecimal, parseMoneyInput } from '@/lib/money';
import type { BookingType, DepositType } from '@/types/api';
import { useSaveBookingType } from '../api';

interface BookingTypeModalProps {
	record: BookingType | null;
	onClose: () => void;
	/** Called after a successful save (guided setup returns to the dashboard from here). */
	onSaved?: () => void;
}

const DURATION_OPTIONS = [ 15, 30, 45, 60, 90, 120, 180, 240, 480 ];
const BUFFER_OPTIONS = [ 0, 5, 10, 15, 30, 60 ];
const CLOSE_MS = 160;

// Seed the defaults the form visibly shows so an untouched "Create" submits
// valid data instead of 422-ing on the required duration field.
const withDefaults = ( record: BookingType | null ): Partial< BookingType > => ( {
	duration: 60,
	active: true,
	...( record ?? {} ),
} );

const initialDepositText = ( record: BookingType | null ): string => {
	if ( record?.deposit_amount === undefined || record.deposit_amount === null ) {
		return '';
	}
	return record.deposit_type === 'fixed'
		? centsToDecimal( record.deposit_amount )
		: String( record.deposit_amount );
};

const choiceStyle = ( selected: boolean ) =>
	( {
		fontSize: 12.5,
		fontWeight: 500,
		borderRadius: 8,
		border: selected ? '2px solid var(--sb-accent)' : '1px solid var(--sb-border)',
		background: selected ? 'var(--sb-accent-light)' : 'var(--sb-bg)',
		color: selected ? 'var(--sb-accent-dark)' : 'var(--sb-muted)',
		cursor: 'pointer',
		fontFamily: 'inherit',
	} ) as const;

const BookingTypeModal = ( { record, onClose, onSaved }: BookingTypeModalProps ) => {
	const isEdit = Boolean( record?.id );
	const [ inputs, setInputs ] = useState< Partial< BookingType > >( () => withDefaults( record ) );
	// Money lives in `inputs` as integer cents; these hold the raw decimal text the
	// owner types so the field isn't reformatted mid-keystroke.
	const [ priceText, setPriceText ] = useState(
		record?.price === undefined ? '' : centsToDecimal( record.price ),
	);
	const [ depositText, setDepositText ] = useState( () => initialDepositText( record ) );
	const { isClosing, close } = useAnimatedClose( onClose, CLOSE_MS );
	const save = useSaveBookingType();

	const set = < K extends keyof BookingType >( key: K, val: BookingType[ K ] | undefined ) =>
		setInputs( prev => ( { ...prev, [ key ]: val } ) );

	const depositType = inputs.deposit_type ?? '';
	const priceError = parseMoneyInput( priceText ).error;
	const depositError = depositType === 'fixed' ? parseMoneyInput( depositText ).error : undefined;
	const hasInputError = Boolean( priceError || depositError );

	const handleSubmit = () => {
		if ( ! hasInputError ) {
			save.mutate( inputs, {
				onSuccess: () => {
					close();
					onSaved?.();
				},
			} );
		}
	};

	const depositChoices: Array< { value: DepositType; label: string } > = [
		{ value: '', label: __( 'No deposit', 'solo-booking' ) },
		{ value: 'percent', label: __( 'Percent', 'solo-booking' ) },
		{ value: 'fixed', label: __( 'Fixed amount', 'solo-booking' ) },
	];

	return (
		<div className={ `sb-overlay ${ isClosing ? 'sb-overlay-exit' : 'sb-overlay-enter' }` }>
			<button
				type="button"
				tabIndex={ -1 }
				aria-label={ __( 'Close', 'solo-booking' ) }
				onClick={ close }
				style={ {
					position: 'absolute',
					inset: 0,
					background: 'none',
					border: 'none',
					cursor: 'default',
				} }
			/>
			<div
				role="dialog"
				aria-modal="true"
				aria-label={
					isEdit ? __( 'Edit Service', 'solo-booking' ) : __( 'New Service', 'solo-booking' )
				}
				className={ isClosing ? 'sb-modal-exit' : 'sb-modal-enter' }
				style={ {
					position: 'relative',
					background: 'var(--sb-card)',
					borderRadius: 18,
					width: 480,
					maxWidth: '92vw',
					boxShadow: 'var(--sb-shadow-lg)',
					overflow: 'hidden',
					maxHeight: '90vh',
					display: 'flex',
					flexDirection: 'column',
				} }
			>
				{ /* Header */ }
				<div
					style={ {
						padding: '22px 26px 18px',
						borderBottom: '1px solid var(--sb-border)',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						flexShrink: 0,
					} }
				>
					<span style={ { fontWeight: 700, fontSize: 16 } }>
						{ isEdit ? __( 'Edit Service', 'solo-booking' ) : __( 'New Service', 'solo-booking' ) }
					</span>
					<button
						type="button"
						className="sb-icon-btn"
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

				{ /* Body */ }
				<div
					style={ {
						padding: '22px 26px',
						display: 'flex',
						flexDirection: 'column',
						gap: 18,
						overflowY: 'auto',
					} }
				>
					<FormField label={ __( 'Service Name', 'solo-booking' ) } required>
						<input
							className="sb-input"
							placeholder={ __( 'e.g. 60-Min Strategy Call', 'solo-booking' ) }
							value={ inputs.name ?? '' }
							onChange={ e => set( 'name', e.target.value ) }
						/>
					</FormField>

					<FormField label={ __( 'Description', 'solo-booking' ) }>
						<textarea
							className="sb-input"
							placeholder={ __( "What's included in this session?", 'solo-booking' ) }
							value={ inputs.description ?? '' }
							onChange={ e => set( 'description', e.target.value ) }
						/>
					</FormField>

					<div className="sb-grid-2" style={ { gap: 14 } }>
						<FormField label={ __( 'Duration', 'solo-booking' ) }>
							<select
								className="sb-input"
								value={ inputs.duration ?? 60 }
								onChange={ e => set( 'duration', Number( e.target.value ) ) }
							>
								{ DURATION_OPTIONS.map( v => (
									<option key={ v } value={ v }>
										{ formatDuration( v ) }
									</option>
								) ) }
							</select>
						</FormField>

						<FormField
							label={ sprintf(
								/* translators: %s: currency code, e.g. "USD" */
								__( 'Price (%s)', 'solo-booking' ),
								soloBooking.currency ?? 'USD',
							) }
							error={ priceError }
						>
							<input
								className="sb-input"
								type="text"
								inputMode="decimal"
								aria-invalid={ Boolean( priceError ) }
								placeholder="0.00"
								value={ priceText }
								onChange={ e => {
									setPriceText( e.target.value );
									set( 'price', parseMoneyInput( e.target.value ).cents ?? 0 );
								} }
							/>
						</FormField>
					</div>

					<FormField label={ __( 'Buffer Time After Session', 'solo-booking' ) }>
						<div style={ { display: 'flex', gap: 6, flexWrap: 'wrap' } }>
							{ BUFFER_OPTIONS.map( v => (
								<button
									key={ v }
									type="button"
									onClick={ () => set( 'buffer_time', v ) }
									style={ {
										...choiceStyle( Number( inputs.buffer_time ?? 0 ) === v ),
										padding: '7px 12px',
									} }
								>
									{ v === 0
										? __( 'None', 'solo-booking' )
										: sprintf(
												/* translators: %d: buffer time in minutes */
												__( '%dm', 'solo-booking' ),
												v,
										  ) }
								</button>
							) ) }
						</div>
					</FormField>

					<FormField label={ __( 'Deposit Type', 'solo-booking' ) }>
						<div style={ { display: 'flex', gap: 8 } }>
							{ depositChoices.map( ( { value, label } ) => (
								<button
									key={ value }
									type="button"
									onClick={ () => {
										set( 'deposit_type', value );
										set( 'deposit_amount', undefined );
										setDepositText( '' );
									} }
									style={ { ...choiceStyle( depositType === value ), flex: 1, padding: '8px 6px' } }
								>
									{ label }
								</button>
							) ) }
						</div>
					</FormField>

					{ depositType && (
						<FormField
							label={
								depositType === 'percent'
									? __( 'Deposit (%)', 'solo-booking' )
									: sprintf(
											/* translators: %s: currency code, e.g. "USD" */
											__( 'Deposit (%s)', 'solo-booking' ),
											soloBooking.currency ?? 'USD',
									  )
							}
							error={ depositError }
						>
							<input
								className="sb-input"
								type={ depositType === 'percent' ? 'number' : 'text' }
								inputMode="decimal"
								min={ depositType === 'percent' ? 0 : undefined }
								max={ depositType === 'percent' ? 100 : undefined }
								aria-invalid={ Boolean( depositError ) }
								placeholder={ depositType === 'percent' ? '30' : '50.00' }
								value={ depositText }
								onChange={ e => {
									setDepositText( e.target.value );
									set(
										'deposit_amount',
										depositType === 'fixed'
											? parseMoneyInput( e.target.value ).cents ?? 0
											: Number( e.target.value ),
									);
								} }
							/>
						</FormField>
					) }
				</div>

				{ /* Footer */ }
				<div
					style={ {
						padding: '16px 26px 22px',
						display: 'flex',
						justifyContent: 'flex-end',
						gap: 10,
						borderTop: '1px solid var(--sb-border)',
						flexShrink: 0,
					} }
				>
					<button type="button" className="sb-btn sb-btn-secondary" onClick={ close }>
						{ __( 'Cancel', 'solo-booking' ) }
					</button>
					<button
						type="button"
						className="sb-btn sb-btn-primary"
						onClick={ handleSubmit }
						disabled={ save.isPending || hasInputError }
						style={ { display: 'inline-flex', alignItems: 'center', gap: 8 } }
					>
						{ save.isPending && <Spinner size={ 14 } /> }
						{ isEdit
							? __( 'Save Changes', 'solo-booking' )
							: __( 'Create Service', 'solo-booking' ) }
					</button>
				</div>
			</div>
		</div>
	);
};

export default BookingTypeModal;
