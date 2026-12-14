import { __ } from '@wordpress/i18n';
import Spinner from '@/components/atoms/Spinner';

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
	<div style={ { display: 'flex', justifyContent: 'flex-end', paddingTop: 8 } }>
		<button
			type="button"
			onClick={ onSave }
			disabled={ isLoading || disabled }
			className="sb-btn sb-btn-primary"
			style={ { display: 'inline-flex', alignItems: 'center', gap: 8 } }
		>
			{ isLoading && <Spinner size={ 14 } color="#fff" /> }
			{ label }
		</button>
	</div>
);

export default SaveRow;
