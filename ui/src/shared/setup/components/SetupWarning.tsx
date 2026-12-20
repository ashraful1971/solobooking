import { useNavigate } from 'react-router';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import Notice from '@/components/molecules/Notice';
import { useBookingPageDialogs } from '../context';
import { STEP_ROUTES, warningText } from '../lib/steps';
import { useOwnerState } from '../useOwnerState';

// Reference: design-concepts/coast-v8/admin.js (renderAdmin → #setup-warning).
const SetupWarning = () => {
	const { state } = useOwnerState();
	const navigate = useNavigate();
	const dialogs = useBookingPageDialogs();

	if ( state?.kind !== 'incomplete_with_bookings' || ! state.nextStep ) {
		return null;
	}
	const step = state.nextStep;

	return (
		<Notice
			tone="warning"
			live="polite"
			className="mb-[var(--sb-gutter)] max-[761px]:flex-wrap max-[761px]:gap-[10px]"
			action={
				<Button
					variant="plain"
					onClick={ () =>
						step === 'publish' ? dialogs.open( 'publish' ) : navigate( STEP_ROUTES[ step ] )
					}
				>
					{ __( 'Continue', 'solo-booking' ) }
				</Button>
			}
		>
			<span className="flex items-center gap-[10px]">
				<Icon name="alert" size={ 16 } />
				{ warningText( step ) }
			</span>
		</Notice>
	);
};

export default SetupWarning;
