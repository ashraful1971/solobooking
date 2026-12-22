import { __, sprintf } from '@wordpress/i18n';
import type { ClientSort, SortDirection } from '@/types/api';

interface ClientSortHeaderProps {
	sort: ClientSort;
	direction: SortDirection;
	onSort: ( key: ClientSort ) => void;
}

const columns = (): [ ClientSort, string ][] => [
	[ 'name', __( 'Client', 'solo-booking' ) ],
	[ 'count', __( 'Bookings', 'solo-booking' ) ],
	[ 'last', __( 'Last booking', 'solo-booking' ) ],
	[ 'next', __( 'Next booking', 'solo-booking' ) ],
	[ 'paid', __( 'Total paid', 'solo-booking' ) ],
];

// Reference: design-concepts/coast-v8/clients.html (.client-grid.labels) and clients.js (data-order).
const ClientSortHeader = ( { sort, direction, onSort }: ClientSortHeaderProps ) => (
	<div
		className="sb-cl-grid sb-cl-labels"
		role="group"
		aria-label={ __( 'Sort clients', 'solo-booking' ) }
	>
		{ columns().map( ( [ key, label ] ) => {
			const active = key === sort;
			const name = active
				? sprintf(
						/* translators: 1: column, e.g. "Total paid"; 2: "ascending" or "descending" */
						__( 'Sort by %1$s, currently %2$s', 'solo-booking' ),
						label,
						direction === 'asc'
							? __( 'ascending', 'solo-booking' )
							: __( 'descending', 'solo-booking' ),
				  )
				: sprintf(
						/* translators: %s: column, e.g. "Total paid" */
						__( 'Sort by %s', 'solo-booking' ),
						label,
				  );
			return (
				<button
					key={ key }
					type="button"
					className="sb-cl-sort"
					data-col={ key }
					data-order={ active ? direction : undefined }
					aria-label={ name }
					onClick={ () => onSort( key ) }
				>
					{ label }
					{ active && <span aria-hidden="true">{ direction === 'asc' ? '↑' : '↓' }</span> }
				</button>
			);
		} ) }
	</div>
);

export default ClientSortHeader;
