import { __, sprintf } from '@wordpress/i18n';
import Avatar from '@/components/atoms/Avatar';
import Dialog from '@/components/organisms/Dialog';
import { formatMoney } from '@/lib/money';
import type { ClientProfile, ClientProfileBooking } from '@/types/api';
import { timeline } from '../lib/timeline';
import { HISTORY_LIMIT } from '../lib/params';
import ProfileVisit from './ProfileVisit';

interface ClientHistoryDialogProps {
	open: boolean;
	profile: ClientProfile;
	onOpenChange: ( open: boolean ) => void;
	onOpenVisit: ( booking: ClientProfileBooking ) => void;
	onCloseAutoFocus?: ( event: Event ) => void;
}

// Reference: design-concepts/coast-v8/clients.js (showHistory), client-history.png.
const ClientHistoryDialog = ( {
	open,
	profile,
	onOpenChange,
	onOpenVisit,
	onCloseAutoFocus,
}: ClientHistoryDialogProps ) => {
	const { client } = profile;
	return (
		<Dialog
			open={ open }
			onOpenChange={ onOpenChange }
			onCloseAutoFocus={ onCloseAutoFocus }
			title={ __( 'Booking history', 'solo-booking' ) }
			size="md"
			className="max-h-[88vh] max-w-[565px] max-[630px]:p-4"
		>
			<div className="sb-cl-history -mt-[2px]">
				<div className="sb-cl-identity">
					<Avatar
						name={ client.name }
						seed={ client.email.toLowerCase() }
						className="size-11 text-[15px]"
					/>
					<div>
						<h3>{ client.name }</h3>
						<small>{ client.email }</small>
					</div>
					<div className="sb-cl-history-total">
						<b className="text-[14.5px] font-[610]">{ formatMoney( client.total_paid ) }</b>
						<small>{ __( 'Total paid', 'solo-booking' ) }</small>
					</div>
				</div>
				{ timeline( profile.bookings ).map( booking => (
					<ProfileVisit
						key={ booking.id }
						booking={ booking }
						today={ profile.today }
						full
						onOpen={ onOpenVisit }
					/>
				) ) }
				{ profile.truncated && (
					<p className="mt-3 text-small text-muted">
						{ sprintf(
							/* translators: %d: number of bookings shown */
							__( 'Showing the latest %d bookings.', 'solo-booking' ),
							HISTORY_LIMIT,
						) }
					</p>
				) }
			</div>
		</Dialog>
	);
};

export default ClientHistoryDialog;
