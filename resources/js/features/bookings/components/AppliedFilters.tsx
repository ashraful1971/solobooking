import { __, sprintf } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import type { FilterKey } from '../lib/screenState';

export interface AppliedFilter {
	key: FilterKey;
	label: string;
}

interface AppliedFiltersProps {
	filters: AppliedFilter[];
	onRemove: ( key: FilterKey ) => void;
	/** Where focus goes once a chip is gone (the filter toggle). */
	afterRemove: () => void;
}

const FilterChip = ( { filter, onRemove }: { filter: AppliedFilter; onRemove: () => void } ) => (
	<button
		type="button"
		data-chip={ filter.key }
		className="sb-bk-chip"
		aria-label={ sprintf(
			/* translators: %s: a filter value, e.g. a service name */
			__( 'Remove %s filter', 'solo-booking' ),
			filter.label,
		) }
		onClick={ onRemove }
	>
		{ filter.label }
		<Icon name="x" size={ 13 } />
	</button>
);

// Reference: design-concepts/coast-v8/bookings.js (#applied chips).
const AppliedFilters = ( { filters, onRemove, afterRemove }: AppliedFiltersProps ) =>
	filters.length === 0 ? null : (
		<div className="mt-4 flex flex-wrap gap-[6px]">
			{ filters.map( filter => (
				<FilterChip
					key={ filter.key }
					filter={ filter }
					onRemove={ () => {
						onRemove( filter.key );
						afterRemove();
					} }
				/>
			) ) }
		</div>
	);

export default AppliedFilters;
