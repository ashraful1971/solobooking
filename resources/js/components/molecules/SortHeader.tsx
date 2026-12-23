import { __, sprintf } from '@wordpress/i18n';
import type { SortDirection } from '@/types/api';

export interface SortColumn< T extends string = string > {
	value: T;
	label: string;
}

interface SortHeaderProps< T extends string > {
	label: string;
	columns: SortColumn< T >[];
	sort: T;
	direction: SortDirection;
	onSort: ( sort: T ) => void;
	/** The screen's grid; its CSS places a column by `[data-sort]`. */
	className?: string;
}

const buttonName = ( label: string, direction: SortDirection | undefined ): string =>
	direction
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

// Column headings that sort a list: a named group of buttons above its rows.
const SortHeader = < T extends string >( {
	label,
	columns,
	sort,
	direction,
	onSort,
	className,
}: SortHeaderProps< T > ) => (
	<div role="group" aria-label={ label } className={ className }>
		{ columns.map( column => {
			const order = column.value === sort ? direction : undefined;
			return (
				<button
					key={ column.value }
					type="button"
					className="sb-sort"
					data-sort={ column.value }
					data-order={ order }
					aria-label={ buttonName( column.label, order ) }
					onClick={ () => onSort( column.value ) }
				>
					{ column.label }
					{ order && <span aria-hidden="true">{ order === 'asc' ? '↑' : '↓' }</span> }
				</button>
			);
		} ) }
	</div>
);

export default SortHeader;
