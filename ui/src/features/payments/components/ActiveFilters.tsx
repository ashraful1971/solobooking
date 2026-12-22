import { __, sprintf } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';

export interface ActiveFilter {
	key: 'method' | 'bucket';
	label: string;
}

interface ActiveFiltersProps {
	filters: ActiveFilter[];
	onClear: ( key: ActiveFilter[ 'key' ] ) => void;
}

// Reference: design-concepts/coast-v8/payments.js (#applied chips).
const ActiveFilters = ( { filters, onClear }: ActiveFiltersProps ) =>
	filters.length === 0 ? null : (
		<div className="mt-4 flex flex-wrap gap-[6px]">
			{ filters.map( filter => (
				<button
					key={ filter.key }
					type="button"
					data-chip={ filter.key }
					aria-label={ sprintf(
						/* translators: %s: a filter value, e.g. Card or a date range */
						__( 'Clear %s filter', 'solo-booking' ),
						filter.label,
					) }
					onClick={ () => onClear( filter.key ) }
					className="inline-flex min-h-[30px] cursor-pointer items-center gap-[6px] rounded-control border border-[var(--sb-color-chip-border)] bg-[var(--sb-color-chip-bg)] px-[10px] py-[5px] text-[12px] font-[550] text-[var(--sb-color-chip-fg)] [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
				>
					{ filter.label }
					<Icon name="x" size={ 13 } />
				</button>
			) ) }
		</div>
	);

export default ActiveFilters;
