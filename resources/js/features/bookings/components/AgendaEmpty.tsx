import { __, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import { EmptyState } from '@/components/molecules/StateViews';
import { shortDay } from '@/lib/dates';
import type { AgendaEmptyKind } from '../lib/emptyState';

interface AgendaEmptyProps {
	kind: AgendaEmptyKind;
	date: string | null;
	onReset: () => void;
	onNew: () => void;
}

// Reference: design-concepts/coast-v8/bookings.js (renderList, the empty branch).
const AgendaEmpty = ( { kind, date, onReset, onNew }: AgendaEmptyProps ) => {
	const day = date ? shortDay( date ) : '';
	const back = (
		<Button id="sb-agenda-reset" onClick={ onReset }>
			{ kind === 'no-matches'
				? __( 'Clear filters', 'solo-booking' )
				: __( 'Back to upcoming', 'solo-booking' ) }
		</Button>
	);
	switch ( kind ) {
		case 'open-day':
		case 'past-day':
			return (
				<EmptyState
					icon="calendar"
					title={ sprintf(
						/* translators: %s: a date, e.g. Thu, Dec 17 */
						__( 'No bookings on %s', 'solo-booking' ),
						day,
					) }
					description={ __( 'Choose another day or return to your agenda.', 'solo-booking' ) }
					action={
						<>
							{ back }
							{ kind === 'open-day' && (
								<Button variant="primary" icon="plus" onClick={ onNew }>
									{ __( 'New booking', 'solo-booking' ) }
								</Button>
							) }
						</>
					}
				/>
			);
		case 'closed-day':
			return (
				<EmptyState
					icon="calendar"
					title={ sprintf(
						/* translators: %s: a date, e.g. Sat, Dec 19 */
						__( 'Closed on %s', 'solo-booking' ),
						day,
					) }
					description={ __( 'Choose another day or return to your agenda.', 'solo-booking' ) }
					action={ back }
				/>
			);
		case 'caught-up':
			return (
				<EmptyState
					icon="check"
					title={ __( 'All caught up', 'solo-booking' ) }
					description={ __( 'There are no pending bookings.', 'solo-booking' ) }
					action={ back }
				/>
			);
		default:
			return (
				<EmptyState
					icon="search"
					title={ __( 'No matching bookings', 'solo-booking' ) }
					description={ __( 'Try another name or clear the filters.', 'solo-booking' ) }
					action={ back }
				/>
			);
	}
};

export default AgendaEmpty;
