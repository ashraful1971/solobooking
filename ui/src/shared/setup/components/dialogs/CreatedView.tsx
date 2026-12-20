import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import CopyField from '@/components/molecules/CopyField';
import { toast } from '@/components/ui/use-toast';
import { useOwnerState } from '../../useOwnerState';
import type { DialogView } from '../../context';
import type { PublishResult } from '../../types';
import { Actions, NewTabLink, PageBanner } from './parts';

interface CreatedViewProps {
	result: PublishResult;
	onView: ( view: DialogView ) => void;
	onClose: () => void;
}

const CreatedView = ( { result, onClose }: CreatedViewProps ) => {
	const { state } = useOwnerState();
	const stillSettingUp = state?.firstRun && ! state.complete;

	let message = __( 'Your page is ready to share with clients.', 'solo-booking' );
	if ( ! result.created ) {
		message = __(
			'We found your existing booking page and are using it. Nothing new was created.',
			'solo-booking',
		);
	} else if ( stillSettingUp ) {
		message = __( 'Your page is ready. Finish setup to start taking bookings.', 'solo-booking' );
	}

	return (
		<>
			<PageBanner title={ result.title } published />
			<p className="text-body leading-[1.55]">{ message }</p>
			<CopyField
				value={ result.url }
				label={ __( 'Booking link', 'solo-booking' ) }
				onCopied={ () => toast( { title: __( 'Booking link copied', 'solo-booking' ) } ) }
			/>
			<Actions>
				<NewTabLink icon="eye" href={ result.url }>
					{ __( 'Preview page', 'solo-booking' ) }
				</NewTabLink>
				<Button variant="primary" icon="check" onClick={ onClose }>
					{ __( 'Done', 'solo-booking' ) }
				</Button>
			</Actions>
		</>
	);
};

export default CreatedView;
