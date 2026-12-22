import Avatar from '@/components/atoms/Avatar';
import { formatMoney } from '@/lib/money';
import type { Client } from '@/types/api';
import BookingDateCell from './BookingDateCell';

interface ClientRowProps {
	client: Client;
	today: string;
	selected: boolean;
	onSelect: ( email: string ) => void;
}

// Reference: design-concepts/coast-v8/clients.js (clientRow). Named by its visible content.
const ClientRow = ( { client, today, selected, onSelect }: ClientRowProps ) => (
	<button
		type="button"
		className="sb-cl-grid sb-cl-row"
		aria-pressed={ selected }
		aria-controls="client-profile"
		data-client={ client.email.toLowerCase() }
		onClick={ () => onSelect( client.email ) }
	>
		<span className="sb-cl-label">
			<Avatar name={ client.name } seed={ client.email.toLowerCase() } className="sb-cl-avatar" />
			<span>
				<b>{ client.name }</b>
				<small className="sb-cl-email">{ client.email }</small>
				<small className="sb-cl-phone">{ client.phone || client.email }</small>
			</span>
		</span>
		<span className="sb-cl-count">{ client.bookings_count }</span>
		<BookingDateCell className="sb-cl-last" startLocal={ client.last_booking } today={ today } />
		<BookingDateCell startLocal={ client.next_booking } today={ today } />
		<span className="sb-cl-paid">{ formatMoney( client.total_paid ) }</span>
	</button>
);

export default ClientRow;
