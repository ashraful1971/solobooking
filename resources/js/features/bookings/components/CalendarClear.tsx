import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Panel from '@/components/atoms/Panel';
import { EmptyState } from '@/components/molecules/StateViews';

interface CalendarClearProps {
	onNew: () => void;
	/** Opens the booking page manager; omitted when there is none to open. */
	onBookingPage?: () => void;
}

// Reference: design-concepts/coast-v8/empty-bookings.png and admin.js (Bookings empty panel).
const CalendarClear = ( { onNew, onBookingPage }: CalendarClearProps ) => (
	<Panel aria-label={ __( 'Bookings list', 'solo-booking' ) }>
		<EmptyState
			icon="calendar"
			title={ __( 'Your calendar is clear', 'solo-booking' ) }
			description={ __(
				'Add an appointment yourself or share your page so clients can choose a time.',
				'solo-booking',
			) }
			action={
				<>
					{ onBookingPage && (
						<Button icon="link" onClick={ onBookingPage }>
							{ __( 'Booking page', 'solo-booking' ) }
						</Button>
					) }
					<Button variant="primary" icon="plus" onClick={ onNew }>
						{ __( 'New booking', 'solo-booking' ) }
					</Button>
				</>
			}
		/>
	</Panel>
);

export default CalendarClear;
