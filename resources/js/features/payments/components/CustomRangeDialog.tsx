import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import FormField from '@/components/molecules/FormField';
import Dialog from '@/components/organisms/Dialog';
import { rangeError } from '../lib/period';

interface CustomRangeDialogProps {
	open: boolean;
	from: string;
	to: string;
	today: string;
	onClose: () => void;
	onApply: ( from: string, to: string ) => void;
	onCloseAutoFocus?: ( event: Event ) => void;
}

// Reference: design-concepts/coast-v8/payments.js (changePeriod 'custom', #payment-range).
const CustomRangeDialog = ( {
	open,
	from: initialFrom,
	to: initialTo,
	today,
	onClose,
	onApply,
	onCloseAutoFocus,
}: CustomRangeDialogProps ) => {
	const [ from, setFrom ] = useState( initialFrom );
	const [ to, setTo ] = useState( initialTo );
	const [ error, setError ] = useState( '' );

	useEffect( () => {
		if ( open ) {
			setFrom( initialFrom );
			setTo( initialTo );
			setError( '' );
		}
	}, [ open, initialFrom, initialTo ] );

	const fromMissing = error !== '' && ! from;
	return (
		<Dialog
			open={ open }
			size="sm"
			title={ __( 'Custom dates', 'solo-booking' ) }
			onOpenChange={ next => ! next && onClose() }
			onCloseAutoFocus={ onCloseAutoFocus }
			className="max-w-[450px]"
		>
			<form
				noValidate
				className="grid gap-4"
				onSubmit={ event => {
					event.preventDefault();
					const problem = rangeError( from, to );
					setError( problem ?? '' );
					if ( ! problem ) {
						onApply( from, to );
					}
				} }
			>
				<div className="grid grid-cols-2 gap-3 max-[400px]:grid-cols-1">
					<FormField
						label={ __( 'From', 'solo-booking' ) }
						error={ fromMissing ? error : undefined }
					>
						<Input
							type="date"
							required
							max={ today }
							value={ from }
							onChange={ event => setFrom( event.target.value ) }
						/>
					</FormField>
					<FormField
						label={ __( 'Through', 'solo-booking' ) }
						error={ error && ! fromMissing ? error : undefined }
					>
						<Input
							type="date"
							required
							max={ today }
							value={ to }
							onChange={ event => setTo( event.target.value ) }
						/>
					</FormField>
				</div>
				<div className="mt-2 flex flex-wrap justify-end gap-[10px]">
					<Button onClick={ onClose }>{ __( 'Cancel', 'solo-booking' ) }</Button>
					<Button type="submit" variant="primary">
						{ __( 'Apply dates', 'solo-booking' ) }
					</Button>
				</div>
			</form>
		</Dialog>
	);
};

export default CustomRangeDialog;
