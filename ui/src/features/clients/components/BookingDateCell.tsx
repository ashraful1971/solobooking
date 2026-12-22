import { __ } from '@wordpress/i18n';
import { cn } from '@/lib/utils';
import { bookingDateCell } from '../lib/bookingDate';

interface BookingDateCellProps {
	startLocal: string | null;
	today: string;
	className?: string;
}

// Reference: design-concepts/coast-v8/clients.js (bookingDateLabel).
const BookingDateCell = ( { startLocal, today, className }: BookingDateCellProps ) => {
	const cell = bookingDateCell( startLocal, today );
	if ( cell.kind === 'none' ) {
		return (
			<span className={ cn( 'sb-cl-date', className ) } data-kind="none">
				<span aria-hidden="true">—</span>
				<span className="sr-only">{ __( 'None', 'solo-booking' ) }</span>
			</span>
		);
	}
	return (
		<span className={ cn( 'sb-cl-date', className ) } data-kind={ cell.kind }>
			{ cell.label }
			{ cell.kind !== 'date' && <small>{ cell.time }</small> }
		</span>
	);
};

export default BookingDateCell;
