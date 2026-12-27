import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import FormField from '@/components/molecules/FormField';
import Dialog from '@/components/organisms/Dialog';
import { validCustom } from '../../lib/period';

interface CustomDatesDialogProps {
	open: boolean;
	onOpenChange: ( open: boolean ) => void;
	today: string;
	initial: { from: string; to: string };
	onApply: ( from: string, to: string ) => void;
}

const CustomDatesDialog = ( {
	open,
	onOpenChange,
	today,
	initial,
	onApply,
}: CustomDatesDialogProps ) => {
	const [ from, setFrom ] = useState( initial.from );
	const [ to, setTo ] = useState( initial.to );
	const reversed = Boolean( from && to && from > to );
	const valid = validCustom( from, to, today );

	return (
		<Dialog
			open={ open }
			onOpenChange={ onOpenChange }
			title={ __( 'Custom dates', 'solo-booking' ) }
		>
			<form
				className="grid gap-4"
				onSubmit={ event => {
					event.preventDefault();
					if ( valid ) {
						onApply( from, to );
					}
				} }
			>
				<FormField label={ __( 'From', 'solo-booking' ) }>
					<Input
						type="date"
						value={ from }
						max={ today }
						required
						onChange={ event => setFrom( event.target.value ) }
					/>
				</FormField>
				<FormField
					label={ __( 'Through', 'solo-booking' ) }
					error={
						reversed
							? __( 'Choose an end date on or after the start date.', 'solo-booking' )
							: undefined
					}
				>
					<Input
						type="date"
						value={ to }
						max={ today }
						required
						invalid={ reversed }
						onChange={ event => setTo( event.target.value ) }
					/>
				</FormField>
				<small className="text-sm text-muted">
					{ __( 'Periods can cover up to a year.', 'solo-booking' ) }
				</small>
				<Button type="submit" variant="primary" disabled={ ! valid }>
					{ __( 'Apply dates', 'solo-booking' ) }
				</Button>
			</form>
		</Dialog>
	);
};

export default CustomDatesDialog;
