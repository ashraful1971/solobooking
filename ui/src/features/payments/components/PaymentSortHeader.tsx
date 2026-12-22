import { __, sprintf } from '@wordpress/i18n';
import type { Direction, SortKey } from '../lib/filters';

interface PaymentSortHeaderProps {
	sort: SortKey;
	direction: Direction;
	onSort: ( sort: SortKey ) => void;
}

const columns = (): [ SortKey, string ][] => [
	[ 'client', __( 'Client', 'solo-booking' ) ],
	[ 'date', __( 'Date', 'solo-booking' ) ],
	[ 'method', __( 'Method', 'solo-booking' ) ],
	[ 'status', __( 'Status', 'solo-booking' ) ],
	[ 'amount', __( 'Amount', 'solo-booking' ) ],
];

function sortLabel( label: string, order?: 'ascending' | 'descending' ): string {
	if ( order === 'ascending' ) {
		/* translators: %s: column name */
		return sprintf( __( 'Sort by %s, currently ascending', 'solo-booking' ), label );
	}
	if ( order === 'descending' ) {
		/* translators: %s: column name */
		return sprintf( __( 'Sort by %s, currently descending', 'solo-booking' ), label );
	}
	/* translators: %s: column name */
	return sprintf( __( 'Sort by %s', 'solo-booking' ), label );
}

// Reference: design-concepts/coast-v8/payments.html (.labels.payment-grid) and clients.css.
const PaymentSortHeader = ( { sort, direction, onSort }: PaymentSortHeaderProps ) => (
	<div
		role="group"
		aria-label={ __( 'Sort payments', 'solo-booking' ) }
		className="sb-pay-grid sb-pay-labels"
	>
		{ columns().map( ( [ key, label ] ) => {
			const current = direction === 'asc' ? 'ascending' : 'descending';
			const order = key === sort ? current : undefined;
			return (
				<button
					key={ key }
					type="button"
					data-sort={ key }
					data-order={ order }
					aria-label={ sortLabel( label, order ) }
					onClick={ () => onSort( key ) }
				>
					{ label }
				</button>
			);
		} ) }
	</div>
);

export default PaymentSortHeader;
