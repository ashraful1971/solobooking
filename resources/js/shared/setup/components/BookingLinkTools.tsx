import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import IconButton from '@/components/atoms/IconButton';
import { useCopy } from '@/hooks/useCopy';
import { toast } from '@/lib/toast';
import { useBookingPageDialogs } from '../context';
import { useOwnerState } from '../useOwnerState';

// Reference: design-concepts/coast-v8/index.html (data-admin=copy-link + chevron).
const BookingLinkTools = () => {
	const { setup, firstRun } = useOwnerState();
	const dialogs = useBookingPageDialogs();
	const { copy } = useCopy();
	const url = setup?.booking_page?.url;

	if ( ! url || firstRun ) {
		return null;
	}

	const onCopy = async () => {
		if ( await copy( url ) ) {
			toast( { title: __( 'Booking link copied', 'solo-booking' ) } );
		} else {
			dialogs.open( 'manage', { selectLink: true } );
		}
	};

	return (
		<div className="flex items-center gap-[2px]">
			<Button icon="link" onClick={ onCopy } className="rounded-e-none">
				{ __( 'Copy booking link', 'solo-booking' ) }
			</Button>
			<IconButton
				icon="chevronDown"
				label={ __( 'Booking page options', 'solo-booking' ) }
				className="rounded-s-none"
				onClick={ () => dialogs.open( 'manage' ) }
			/>
		</div>
	);
};

export default BookingLinkTools;
