import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import FormField from '@/components/molecules/FormField';
import Dialog from '@/components/organisms/Dialog';

interface JumpToDateDialogProps {
	open: boolean;
	initial: string;
	onClose: () => void;
	onJump: ( date: string ) => void;
	onCloseAutoFocus?: ( event: Event ) => void;
}

// Reference: design-concepts/coast-v8/bookings.js (jumpToDate).
const JumpToDateDialog = ( {
	open,
	initial,
	onClose,
	onJump,
	onCloseAutoFocus,
}: JumpToDateDialogProps ) => {
	const [ value, setValue ] = useState( initial );
	useEffect( () => {
		if ( open ) {
			setValue( initial );
		}
	}, [ open, initial ] );
	return (
		<Dialog
			open={ open }
			size="sm"
			title={ __( 'Jump to date', 'solo-booking' ) }
			onOpenChange={ next => ! next && onClose() }
			onCloseAutoFocus={ onCloseAutoFocus }
		>
			<form
				className="grid gap-4"
				onSubmit={ event => {
					event.preventDefault();
					if ( value ) {
						onJump( value );
					}
				} }
			>
				<FormField label={ __( 'Date', 'solo-booking' ) }>
					<Input
						type="date"
						required
						value={ value }
						onChange={ event => setValue( event.target.value ) }
					/>
				</FormField>
				<Button type="submit" variant="primary" className="justify-self-end">
					{ __( 'Show bookings', 'solo-booking' ) }
				</Button>
			</form>
		</Dialog>
	);
};

export default JumpToDateDialog;
