import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';

interface SaveRowProps {
	onSave: () => void;
	isLoading?: boolean;
	disabled?: boolean;
	label?: string;
}

const SaveRow = ( {
	onSave,
	isLoading,
	disabled,
	label = __( 'Save Changes', 'solo-booking' ),
}: SaveRowProps ) => (
	<div className="flex justify-end pt-2">
		<Button variant="primary" onClick={ onSave } loading={ isLoading } disabled={ disabled }>
			{ label }
		</Button>
	</div>
);

export default SaveRow;
