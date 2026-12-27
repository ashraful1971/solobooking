import { Fragment } from '@wordpress/element';
import type { Booking } from '@/types/api';
import { groupByDay } from '../lib/agenda';
import AgendaRow from './AgendaRow';
import DateHeading from './DateHeading';

interface AgendaListProps {
	bookings: Booking[];
	today: string;
	busy: boolean;
	highlightId: number | null;
	onOpen: ( booking: Booking ) => void;
	onHighlight: ( id: number | null ) => void;
}

const AgendaList = ( {
	bookings,
	today,
	busy,
	highlightId,
	onOpen,
	onHighlight,
}: AgendaListProps ) => (
	<div aria-busy={ busy } className="pb-[10px]">
		{ groupByDay( bookings ).map( group => (
			<Fragment key={ group.date }>
				<DateHeading date={ group.date } today={ today } />
				{ group.bookings.map( booking => (
					<AgendaRow
						key={ booking.id }
						booking={ booking }
						highlighted={ highlightId === booking.id }
						onOpen={ onOpen }
						onHighlight={ onHighlight }
					/>
				) ) }
			</Fragment>
		) ) }
	</div>
);

export default AgendaList;
